import { WORKSPACE_PROJECT_ID } from '../firebase.ts';

export class WorkspaceApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
  }
}

export const CHAT_CONSOLE_CONFIG_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${WORKSPACE_PROJECT_ID}`;

// ───────────────────────────────────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────────────────────────────────
export function decodeBase64Url(input: string): string {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

export function encodeRfc2822Message(params: { to: string; subject: string; body: string }): string {
  const safeSubject = `=?UTF-8?B?${btoa(unescape(encodeURIComponent(params.subject)))}?=`;
  const raw = [
    `To: ${params.to.trim()}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    btoa(unescape(encodeURIComponent(params.body))),
  ].join('\r\n');

  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function wsFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) msg = errBody.error.message;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new WorkspaceApiError(res.status, msg);
  }
  if (res.status === 204) return {} as T;
  return (await res.json()) as T;
}

// ───────────────────────────────────────────────────────────────────────────
// Google Contacts (People API)
// ───────────────────────────────────────────────────────────────────────────
export interface WorkspaceContact {
  resourceName: string;
  name: string;
  email: string;
  phone: string;
  photoUrl: string;
  organization: string;
  source: 'contacts' | 'other';
}

interface RawPerson {
  resourceName?: string;
  names?: Array<{ displayName?: string }>;
  emailAddresses?: Array<{ value?: string }>;
  phoneNumbers?: Array<{ value?: string }>;
  photos?: Array<{ url?: string }>;
  organizations?: Array<{ name?: string; title?: string }>;
}

function mapPerson(p: RawPerson, source: 'contacts' | 'other'): WorkspaceContact {
  const org = p.organizations?.[0];
  return {
    resourceName: p.resourceName || '',
    name: p.names?.[0]?.displayName || p.emailAddresses?.[0]?.value || 'Unnamed Contact',
    email: p.emailAddresses?.[0]?.value || '',
    phone: p.phoneNumbers?.[0]?.value || '',
    photoUrl: p.photos?.[0]?.url || '',
    organization: org ? [org.title, org.name].filter(Boolean).join(' · ') : '',
    source,
  };
}

export async function fetchContacts(token: string): Promise<WorkspaceContact[]> {
  const data = await wsFetch<{ connections?: RawPerson[] }>(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,photos,organizations&pageSize=100&sortOrder=FIRST_NAME_ASCENDING',
    token
  );
  return (data.connections || []).map((p) => mapPerson(p, 'contacts'));
}

export async function fetchOtherContacts(token: string): Promise<WorkspaceContact[]> {
  const data = await wsFetch<{ otherContacts?: RawPerson[] }>(
    'https://people.googleapis.com/v1/otherContacts?readMask=names,emailAddresses,phoneNumbers,photos&pageSize=50',
    token
  );
  return (data.otherContacts || []).map((p) => mapPerson(p, 'other'));
}

export async function createContact(
  token: string,
  payload: { givenName: string; familyName?: string; email?: string; phone?: string }
): Promise<WorkspaceContact> {
  const body: Record<string, unknown> = {
    names: [{ givenName: payload.givenName.trim(), familyName: payload.familyName?.trim() || '' }],
  };
  if (payload.email?.trim()) {
    body.emailAddresses = [{ value: payload.email.trim() }];
  }
  if (payload.phone?.trim()) {
    body.phoneNumbers = [{ value: payload.phone.trim() }];
  }
  const created = await wsFetch<RawPerson>(
    'https://people.googleapis.com/v1/people:createContact',
    token,
    { method: 'POST', body: JSON.stringify(body) }
  );
  return mapPerson(created, 'contacts');
}

export async function deleteContact(token: string, resourceName: string): Promise<void> {
  await wsFetch<Record<string, unknown>>(
    `https://people.googleapis.com/v1/${resourceName}:deleteContact`,
    token,
    { method: 'DELETE' }
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Gmail API
// ───────────────────────────────────────────────────────────────────────────
export interface GmailSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  unread: boolean;
}

export interface GmailDetail extends GmailSummary {
  bodyText: string;
}

interface RawGmailMessage {
  id: string;
  threadId: string;
  snippet?: string;
  labelIds?: string[];
  payload?: {
    mimeType?: string;
    headers?: Array<{ name?: string; value?: string }>;
    body?: { data?: string };
    parts?: RawGmailPart[];
  };
}

interface RawGmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: RawGmailPart[];
}

function getHeader(headers: Array<{ name?: string; value?: string }> | undefined, name: string): string {
  const found = headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return found?.value || '';
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

function extractBodyText(payload?: RawGmailMessage['payload']): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  const searchParts = (parts: RawGmailPart[] | undefined, targetMime: string): string => {
    if (!parts) return '';
    for (const part of parts) {
      if (part.mimeType === targetMime && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
      if (part.parts) {
        const nested = searchParts(part.parts, targetMime);
        if (nested) return nested;
      }
    }
    return '';
  };
  const plain = searchParts(payload.parts, 'text/plain');
  if (plain) return plain;
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return stripHtmlTags(decodeBase64Url(payload.body.data));
  }
  const html = searchParts(payload.parts, 'text/html');
  if (html) return stripHtmlTags(html);
  if (payload.body?.data) return decodeBase64Url(payload.body.data);
  return '';
}

export async function fetchGmailMessages(token: string, query = ''): Promise<GmailSummary[]> {
  const qs = new URLSearchParams({ maxResults: '20' });
  if (query.trim()) qs.set('q', query.trim());
  const list = await wsFetch<{ messages?: Array<{ id: string; threadId: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${qs.toString()}`,
    token
  );
  const refs = list.messages || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((ref) =>
      wsFetch<RawGmailMessage>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${ref.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
        token
      ).catch(() => null)
    )
  );

  return details
    .filter((d): d is RawGmailMessage => Boolean(d))
    .map((m) => ({
      id: m.id,
      threadId: m.threadId,
      subject: getHeader(m.payload?.headers, 'Subject') || '(No subject)',
      from: getHeader(m.payload?.headers, 'From'),
      to: getHeader(m.payload?.headers, 'To'),
      date: getHeader(m.payload?.headers, 'Date'),
      snippet: m.snippet || '',
      unread: Boolean(m.labelIds?.includes('UNREAD')),
    }));
}

export async function fetchGmailMessageDetail(token: string, id: string): Promise<GmailDetail> {
  const m = await wsFetch<RawGmailMessage>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
    token
  );
  return {
    id: m.id,
    threadId: m.threadId,
    subject: getHeader(m.payload?.headers, 'Subject') || '(No subject)',
    from: getHeader(m.payload?.headers, 'From'),
    to: getHeader(m.payload?.headers, 'To'),
    date: getHeader(m.payload?.headers, 'Date'),
    snippet: m.snippet || '',
    unread: Boolean(m.labelIds?.includes('UNREAD')),
    bodyText: extractBodyText(m.payload) || m.snippet || '',
  };
}

export async function sendGmailMessage(
  token: string,
  params: { to: string; subject: string; body: string }
): Promise<{ id: string }> {
  const raw = encodeRfc2822Message(params);
  return wsFetch<{ id: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    token,
    { method: 'POST', body: JSON.stringify({ raw }) }
  );
}

export async function trashGmailMessage(token: string, id: string): Promise<void> {
  await wsFetch<Record<string, unknown>>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}/trash`,
    token,
    { method: 'POST' }
  );
}

// ───────────────────────────────────────────────────────────────────────────
// Google Chat API
// ───────────────────────────────────────────────────────────────────────────
export interface GoogleChatSpace {
  name: string;
  displayName: string;
  spaceType: string;
}

export interface GoogleChatMessage {
  name: string;
  text: string;
  createTime: string;
  senderName: string;
}

export async function fetchChatSpaces(token: string): Promise<GoogleChatSpace[]> {
  const data = await wsFetch<{
    spaces?: Array<{ name?: string; displayName?: string; spaceType?: string; type?: string }>;
  }>('https://chat.googleapis.com/v1/spaces?pageSize=50', token);
  return (data.spaces || []).map((s) => ({
    name: s.name || '',
    displayName: s.displayName || s.name || 'Unnamed Space',
    spaceType: s.spaceType || s.type || 'SPACE',
  }));
}

export async function createChatSpace(token: string, displayName: string): Promise<GoogleChatSpace> {
  const s = await wsFetch<{ name?: string; displayName?: string; spaceType?: string }>(
    'https://chat.googleapis.com/v1/spaces',
    token,
    {
      method: 'POST',
      body: JSON.stringify({ spaceType: 'SPACE', displayName: displayName.trim() }),
    }
  );
  return {
    name: s.name || '',
    displayName: s.displayName || displayName.trim(),
    spaceType: s.spaceType || 'SPACE',
  };
}

export async function fetchChatMessages(token: string, spaceName: string): Promise<GoogleChatMessage[]> {
  const data = await wsFetch<{
    messages?: Array<{
      name?: string;
      text?: string;
      createTime?: string;
      sender?: { displayName?: string; name?: string };
    }>;
  }>(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=50`, token);
  return (data.messages || []).map((m) => ({
    name: m.name || '',
    text: m.text || '',
    createTime: m.createTime || '',
    senderName: m.sender?.displayName || m.sender?.name || 'Member',
  }));
}

export async function sendChatMessage(
  token: string,
  spaceName: string,
  text: string
): Promise<GoogleChatMessage> {
  const m = await wsFetch<{
    name?: string;
    text?: string;
    createTime?: string;
    sender?: { displayName?: string; name?: string };
  }>(`https://chat.googleapis.com/v1/${spaceName}/messages`, token, {
    method: 'POST',
    body: JSON.stringify({ text: text.trim() }),
  });
  return {
    name: m.name || '',
    text: m.text || text.trim(),
    createTime: m.createTime || new Date().toISOString(),
    senderName: m.sender?.displayName || 'You',
  };
}

// ───────────────────────────────────────────────────────────────────────────
// Google Picker API (Client-side widget — NO developer key)
// ───────────────────────────────────────────────────────────────────────────
export interface PickedDriveFile {
  id: string;
  name: string;
  mimeType: string;
  url: string;
  iconUrl?: string;
  sizeBytes?: number;
  lastEditedUtc?: number;
}

interface GooglePickerGlobal {
  gapi?: {
    load: (name: string, callback: () => void) => void;
  };
  google?: {
    picker?: {
      ViewId: { DOCS: unknown };
      Action: { PICKED: string; CANCEL: string };
      PickerBuilder: new () => {
        addView: (view: unknown) => {
          setOAuthToken: (token: string) => {
            setCallback: (cb: (data: { action: string; docs?: PickedDriveFile[] }) => void) => {
              setOrigin: (origin: string) => {
                build: () => { setVisible: (visible: boolean) => void };
              };
            };
          };
        };
      };
    };
  };
}

let pickerLoadPromise: Promise<void> | null = null;

export function loadGooglePickerScript(): Promise<void> {
  const win = window as unknown as GooglePickerGlobal;
  if (win.google?.picker) return Promise.resolve();
  if (pickerLoadPromise) return pickerLoadPromise;

  pickerLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src="https://apis.google.com/js/api.js"]');
    const onScriptLoad = () => {
      if (!win.gapi) {
        reject(new Error('Google API script loaded without gapi global.'));
        return;
      }
      win.gapi.load('picker', () => {
        resolve();
      });
    };
    if (existing) {
      if (win.gapi) onScriptLoad();
      else existing.addEventListener('load', onScriptLoad);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.defer = true;
    script.onload = onScriptLoad;
    script.onerror = () => {
      pickerLoadPromise = null;
      reject(new Error('Failed to load Google Picker script.'));
    };
    document.body.appendChild(script);
  });

  return pickerLoadPromise;
}

export async function openGooglePicker(
  accessToken: string,
  onPicked: (files: PickedDriveFile[]) => void
): Promise<void> {
  await loadGooglePickerScript();
  const win = window as unknown as GooglePickerGlobal;
  const pickerNs = win.google?.picker;
  if (!pickerNs) {
    throw new Error('Google Picker failed to initialize.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  const picker = new pickerNs.PickerBuilder()
    .addView(pickerNs.ViewId.DOCS)
    .setOAuthToken(accessToken)
    .setCallback((data) => {
      if (data.action === pickerNs.Action.PICKED && Array.isArray(data.docs)) {
        onPicked(data.docs);
      }
    })
    .setOrigin(pickerOrigin)
    .build();

  picker.setVisible(true);
}
