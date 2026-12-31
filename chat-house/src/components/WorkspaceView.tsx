import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Mail,
  MessageSquare,
  FolderOpen,
  Search,
  RefreshCw,
  Plus,
  Trash2,
  Send,
  Copy,
  ExternalLink,
  LogOut,
  AlertCircle,
  Loader2,
  Reply,
  ArrowLeft,
  X,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { useApp } from '../context/AppContext.tsx';
import {
  auth,
  connectGoogleWorkspacePopup,
  getWorkspaceAccessToken,
  clearWorkspaceAccessToken,
  subscribeFirebaseAuth,
} from '../firebase.ts';
import {
  CHAT_CONSOLE_CONFIG_URL,
  WorkspaceApiError,
  fetchContacts,
  fetchOtherContacts,
  createContact,
  deleteContact,
  fetchGmailMessages,
  fetchGmailMessageDetail,
  sendGmailMessage,
  trashGmailMessage,
  fetchChatSpaces,
  createChatSpace,
  fetchChatMessages,
  sendChatMessage,
  openGooglePicker,
  type WorkspaceContact,
  type GmailSummary,
  type GmailDetail,
  type GoogleChatSpace,
  type GoogleChatMessage,
  type PickedDriveFile,
} from '../utils/workspaceApi.ts';
import { ConfirmActionModal } from './ConfirmActionModal.tsx';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice.tsx';

type WorkspaceSubTab = 'contacts' | 'gmail' | 'chat' | 'picker';

interface ConfirmState {
  title: string;
  description: string;
  detail?: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

interface WorkspaceViewProps {
  onToast: (msg: string) => void;
}

const GoogleSignInButton: React.FC<{ onClick: () => void; loading: boolean; label: string }> = ({
  onClick,
  loading,
  label,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading}
    className="inline-flex items-center justify-center gap-3 h-11 px-6 rounded-lg bg-white hover:bg-slate-50 active:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 shadow-xs text-sm font-medium transition-colors disabled:opacity-60"
  >
    {loading ? (
      <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
    ) : (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
    )}
    <span>{label}</span>
  </button>
);

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({ onToast }) => {
  const { lang, token: chToken, activeGroupId, groups, setActiveTab } = useApp();
  const bn = lang === 'bn';

  const [fbUser, setFbUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [wsToken, setWsToken] = useState<string | null>(getWorkspaceAccessToken());
  const [isConnecting, setIsConnecting] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState(false);
  const [subTab, setSubTab] = useState<WorkspaceSubTab>('contacts');

  // Confirmation modal state
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Contacts state
  const [contactsSource, setContactsSource] = useState<'contacts' | 'other'>('contacts');
  const [contacts, setContacts] = useState<WorkspaceContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState<string | null>(null);
  const [contactsQuery, setContactsQuery] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContact, setNewContact] = useState({ givenName: '', familyName: '', email: '', phone: '' });

  // Gmail state
  const [gmailQuery, setGmailQuery] = useState('');
  const [emails, setEmails] = useState<GmailSummary[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [emailsError, setEmailsError] = useState<string | null>(null);
  const [selectedEmail, setSelectedEmail] = useState<GmailDetail | null>(null);
  const [emailDetailLoading, setEmailDetailLoading] = useState(false);
  const [showCompose, setShowCompose] = useState(false);
  const [composeForm, setComposeForm] = useState({ to: '', subject: '', body: '' });

  // Google Chat state
  const [spaces, setSpaces] = useState<GoogleChatSpace[]>([]);
  const [spacesLoading, setSpacesLoading] = useState(false);
  const [chatError, setChatError] = useState<{ message: string; isConfigOrAccount: boolean } | null>(null);
  const [activeSpace, setActiveSpace] = useState<GoogleChatSpace | null>(null);
  const [chatMessages, setChatMessages] = useState<GoogleChatMessage[]>([]);
  const [chatMessagesLoading, setChatMessagesLoading] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  const [showCreateSpace, setShowCreateSpace] = useState(false);

  // Google Picker state
  const [pickedFiles, setPickedFiles] = useState<PickedDriveFile[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((user, accessToken) => {
      setFbUser(user);
      setWsToken(accessToken);
    });
    return () => unsub();
  }, []);

  const handleUnauthorized = useCallback(
    (err: unknown) => {
      if (err instanceof WorkspaceApiError && err.status === 401) {
        clearWorkspaceAccessToken();
        setWsToken(null);
        setAuthNotice(
          bn
            ? 'আপনার Google সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার সাইন-ইন করুন।'
            : 'Your Google session expired. Please sign in again to reconnect.'
        );
        return true;
      }
      return false;
    },
    [bn]
  );

  const handleConnectGoogle = async () => {
    setIsConnecting(true);
    setAuthNotice(null);
    setUnauthorizedDomain(false);
    try {
      const res = await connectGoogleWorkspacePopup();
      setFbUser(res.user);
      setWsToken(res.accessToken);
      onToast(bn ? 'Google Workspace সফলভাবে যুক্ত হয়েছে!' : 'Google Workspace connected!');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthNotice(bn ? 'সাইন-ইন বাতিল করা হয়েছে।' : 'Sign-in was cancelled.');
      } else if (code === 'auth/popup-blocked') {
        setAuthNotice(bn ? 'পপআপ ব্লক করা আছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।' : 'Pop-up was blocked. Please allow pop-ups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedDomain(true);
      } else {
        setAuthNotice(err instanceof Error ? err.message : 'Could not connect Google Workspace.');
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    clearWorkspaceAccessToken();
    setWsToken(null);
    setContacts([]);
    setEmails([]);
    setSelectedEmail(null);
    setSpaces([]);
    setActiveSpace(null);
    setChatMessages([]);
    setPickedFiles([]);
    onToast(bn ? 'Google Workspace সংযোগ বিচ্ছিন্ন করা হয়েছে।' : 'Disconnected Google Workspace.');
  };

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        onToast(err instanceof Error ? err.message : 'Action failed.');
      }
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  // Loaders
  const loadContacts = useCallback(
    async (tok: string, source: 'contacts' | 'other') => {
      setContactsLoading(true);
      setContactsError(null);
      try {
        const list = source === 'contacts' ? await fetchContacts(tok) : await fetchOtherContacts(tok);
        setContacts(list);
      } catch (err) {
        if (!handleUnauthorized(err)) {
          setContactsError(err instanceof Error ? err.message : 'Failed to load contacts.');
        }
      } finally {
        setContactsLoading(false);
      }
    },
    [handleUnauthorized]
  );

  const loadEmails = useCallback(
    async (tok: string, query: string) => {
      setEmailsLoading(true);
      setEmailsError(null);
      try {
        const list = await fetchGmailMessages(tok, query);
        setEmails(list);
      } catch (err) {
        if (!handleUnauthorized(err)) {
          setEmailsError(err instanceof Error ? err.message : 'Failed to load emails.');
        }
      } finally {
        setEmailsLoading(false);
      }
    },
    [handleUnauthorized]
  );

  const loadSpaces = useCallback(
    async (tok: string) => {
      setSpacesLoading(true);
      setChatError(null);
      try {
        const list = await fetchChatSpaces(tok);
        setSpaces(list);
      } catch (err) {
        if (handleUnauthorized(err)) return;
        const msg = err instanceof Error ? err.message : 'Failed to load Google Chat spaces.';
        const status = err instanceof WorkspaceApiError ? err.status : 0;
        const isConfigOrAccount =
          status === 404 ||
          status === 403 ||
          msg.toLowerCase().includes('chat app not found') ||
          msg.toLowerCase().includes('workspace account');
        setChatError({ message: msg, isConfigOrAccount });
      } finally {
        setSpacesLoading(false);
      }
    },
    [handleUnauthorized]
  );

  const loadSpaceMessages = useCallback(
    async (tok: string, spaceName: string) => {
      setChatMessagesLoading(true);
      try {
        const list = await fetchChatMessages(tok, spaceName);
        setChatMessages(list);
      } catch (err) {
        if (!handleUnauthorized(err)) {
          onToast(err instanceof Error ? err.message : 'Failed to load messages.');
        }
      } finally {
        setChatMessagesLoading(false);
      }
    },
    [handleUnauthorized, onToast]
  );

  useEffect(() => {
    if (!wsToken) return;
    if (subTab === 'contacts') void loadContacts(wsToken, contactsSource);
    else if (subTab === 'gmail') void loadEmails(wsToken, gmailQuery);
    else if (subTab === 'chat') void loadSpaces(wsToken);
  }, [wsToken, subTab, contactsSource, loadContacts, loadEmails, loadSpaces]);

  useEffect(() => {
    if (!wsToken || !activeSpace) return;
    void loadSpaceMessages(wsToken, activeSpace.name);
  }, [wsToken, activeSpace, loadSpaceMessages]);

  // Actions
  const openEmailDetail = async (summary: GmailSummary) => {
    if (!wsToken) return;
    setEmailDetailLoading(true);
    try {
      const detail = await fetchGmailMessageDetail(wsToken, summary.id);
      setSelectedEmail(detail);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        onToast(err instanceof Error ? err.message : 'Could not open email.');
      }
    } finally {
      setEmailDetailLoading(false);
    }
  };

  const requestSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsToken || !composeForm.to.trim()) return;
    const payload = { ...composeForm };
    setConfirmState({
      title: bn ? 'ইমেইল পাঠাবেন?' : 'Send this email?',
      description: bn
        ? `${payload.to} ঠিকানায় আপনার Gmail অ্যাকাউন্ট থেকে এই ইমেইলটি পাঠানো হবে।`
        : `This will send an email from your Gmail account to ${payload.to}.`,
      detail: `Subject: ${payload.subject || '(No subject)'}\n\n${payload.body.slice(0, 280)}`,
      confirmLabel: bn ? 'হ্যাঁ, পাঠান' : 'Send Email',
      onConfirm: async () => {
        await sendGmailMessage(wsToken, payload);
        setShowCompose(false);
        setComposeForm({ to: '', subject: '', body: '' });
        onToast(bn ? 'ইমেইল সফলভাবে পাঠানো হয়েছে!' : 'Email sent successfully!');
        void loadEmails(wsToken, gmailQuery);
      },
    });
  };

  const requestTrashEmail = (msg: GmailSummary) => {
    if (!wsToken) return;
    setConfirmState({
      title: bn ? 'ইমেইল ট্র্যাশে পাঠাবেন?' : 'Move email to Trash?',
      description: bn
        ? 'এই ইমেইলটি আপনার Gmail ট্র্যাশ ফোল্ডারে সরিয়ে নেওয়া হবে।'
        : 'This email will be moved to your Gmail Trash folder.',
      detail: `${msg.subject}\nFrom: ${msg.from}`,
      confirmLabel: bn ? 'ট্র্যাশে সরান' : 'Move to Trash',
      danger: true,
      onConfirm: async () => {
        await trashGmailMessage(wsToken, msg.id);
        setEmails((prev) => prev.filter((item) => item.id !== msg.id));
        if (selectedEmail?.id === msg.id) setSelectedEmail(null);
        onToast(bn ? 'ইমেইল ট্র্যাশে পাঠানো হয়েছে।' : 'Email moved to Trash.');
      },
    });
  };

  const requestCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsToken || !newContact.givenName.trim()) return;
    const payload = { ...newContact };
    setConfirmState({
      title: bn ? 'নতুন কন্টাক্ট যুক্ত করবেন?' : 'Add new Google Contact?',
      description: bn
        ? 'আপনার Google Contacts তালিকায় নিচের তথ্যটি সংরক্ষণ করা হবে।'
        : 'This contact will be saved to your Google Contacts.',
      detail: `${payload.givenName} ${payload.familyName}\n${payload.email || ''}\n${payload.phone || ''}`.trim(),
      confirmLabel: bn ? 'কন্টাক্ট সেভ করুন' : 'Save Contact',
      onConfirm: async () => {
        const created = await createContact(wsToken, payload);
        setContacts((prev) => [created, ...prev]);
        setShowAddContact(false);
        setNewContact({ givenName: '', familyName: '', email: '', phone: '' });
        onToast(bn ? 'কন্টাক্ট সেভ হয়েছে!' : 'Contact added!');
      },
    });
  };

  const requestDeleteContact = (c: WorkspaceContact) => {
    if (!wsToken || !c.resourceName) return;
    setConfirmState({
      title: bn ? 'কন্টাক্ট মুছে ফেলবেন?' : 'Delete Google Contact?',
      description: bn
        ? `"${c.name}" আপনার Google Contacts থেকে স্থায়ীভাবে মুছে যাবে।`
        : `"${c.name}" will be permanently deleted from your Google Contacts.`,
      detail: c.email || c.phone || c.name,
      confirmLabel: bn ? 'স্থায়ীভাবে মুছুন' : 'Delete Contact',
      danger: true,
      onConfirm: async () => {
        await deleteContact(wsToken, c.resourceName);
        setContacts((prev) => prev.filter((item) => item.resourceName !== c.resourceName));
        onToast(bn ? 'কন্টাক্ট মুছে ফেলা হয়েছে।' : 'Contact deleted.');
      },
    });
  };

  const requestCreateSpace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsToken || !newSpaceName.trim()) return;
    const name = newSpaceName.trim();
    setConfirmState({
      title: bn ? 'নতুন Google Chat স্পেস তৈরি করবেন?' : 'Create Google Chat space?',
      description: bn
        ? `আপনার Google Chat অ্যাকাউন্টে "${name}" নামে একটি নতুন স্পেস তৈরি হবে।`
        : `A new space named "${name}" will be created in Google Chat.`,
      confirmLabel: bn ? 'স্পেস তৈরি করুন' : 'Create Space',
      onConfirm: async () => {
        const created = await createChatSpace(wsToken, name);
        setSpaces((prev) => [created, ...prev]);
        setActiveSpace(created);
        setShowCreateSpace(false);
        setNewSpaceName('');
        onToast(bn ? 'Google Chat স্পেস তৈরি হয়েছে!' : 'Space created!');
      },
    });
  };

  const requestSendChatMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsToken || !activeSpace || !chatDraft.trim()) return;
    const text = chatDraft.trim();
    const space = activeSpace;
    setConfirmState({
      title: bn ? 'Google Chat মেসেজ পাঠাবেন?' : 'Send Google Chat message?',
      description: bn
        ? `"${space.displayName}" স্পেসে এই মেসেজটি পাঠানো হবে।`
        : `This message will be posted to "${space.displayName}".`,
      detail: text,
      confirmLabel: bn ? 'মেসেজ পাঠান' : 'Send Message',
      onConfirm: async () => {
        const sent = await sendChatMessage(wsToken, space.name, text);
        setChatMessages((prev) => [...prev, sent]);
        setChatDraft('');
        onToast(bn ? 'মেসেজ পাঠানো হয়েছে!' : 'Message sent to Google Chat!');
      },
    });
  };

  const handleOpenPicker = async () => {
    if (!wsToken) return;
    setPickerLoading(true);
    setPickerError(null);
    try {
      await openGooglePicker(wsToken, (files) => {
        setPickedFiles((prev) => {
          const seen = new Set(prev.map((f) => f.id));
          return [...files.filter((f) => !seen.has(f.id)), ...prev];
        });
        onToast(
          bn
            ? `${files.length}টি ফাইল নির্বাচন করা হয়েছে!`
            : `Picked ${files.length} file(s) from Google Drive.`
        );
      });
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setPickerError(err instanceof Error ? err.message : 'Failed to open Google Picker.');
      }
    } finally {
      setPickerLoading(false);
    }
  };

  const shareFileToChatHouse = async (file: PickedDriveFile) => {
    const targetGroupId = activeGroupId || groups[0]?.id;
    if (!chToken || !targetGroupId) {
      onToast(
        bn
          ? 'গ্রুপে শেয়ার করতে আগে Chat House-এ লগইন করে একটি গ্রুপ নির্বাচন করুন।'
          : 'Sign in to Chat House and join a group first to share.'
      );
      return;
    }
    try {
      const res = await fetch(`/api/groups/${targetGroupId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${chToken}`,
        },
        body: JSON.stringify({
          type: 'text',
          content: `📎 Shared from Google Drive: ${file.name}\n${file.url}`,
        }),
      });
      if (res.ok) {
        onToast(bn ? 'ফাইলের লিংক গ্রুপে শেয়ার করা হয়েছে!' : 'File link shared to group!');
        setActiveTab('chats');
      } else {
        const d = await res.json().catch(() => ({}));
        onToast(d.error || 'Could not share file link.');
      }
    } catch {
      onToast('Network error sharing file link.');
    }
  };

  const filteredContacts = contacts.filter((c) => {
    const q = contactsQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  // ── Signed-out / Not Connected Connect Screen (NO fake data!) ──────────
  if (!wsToken) {
    return (
      <div className="max-w-4xl mx-auto p-6 sm:p-10">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="max-w-lg mx-auto space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {bn ? 'Google Workspace যুক্ত করুন' : 'Connect Google Workspace'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {bn
                ? 'আপনার অনুমতিতে সরাসরি Chat House-এর ভেতর থেকেই Contacts, Gmail, Google Chat এবং Google Drive ফাইল ব্যবহার করুন।'
                : 'Access your real Contacts, Gmail, Google Chat, and Drive files right inside Chat House with your permission.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left pt-2">
            {[
              { icon: Users, title: 'Contacts', desc: bn ? 'কন্টাক্ট দেখা, যোগ ও মুছা' : 'Browse, add & manage contacts' },
              { icon: Mail, title: 'Gmail', desc: bn ? 'ইমেইল পড়া, পাঠানো ও ট্র্যাশ' : 'Read, compose & send emails' },
              { icon: MessageSquare, title: 'Google Chat', desc: bn ? 'স্পেস ও মেসেজ দেখা/পাঠানো' : 'Spaces & Workspace messaging' },
              { icon: FolderOpen, title: 'Google Picker', desc: bn ? 'Drive ফাইল বাছাই ও শেয়ার' : 'Pick & share Drive files' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{item.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                </div>
              );
            })}
          </div>

          {unauthorizedDomain && (
            <div className="max-w-md mx-auto">
              <UnauthorizedDomainNotice lang={lang} />
            </div>
          )}

          {authNotice && (
            <div className="max-w-md mx-auto flex items-start gap-2 text-left px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="pt-2">
            <GoogleSignInButton
              onClick={handleConnectGoogle}
              loading={isConnecting}
              label={bn ? 'Google দিয়ে সাইন ইন করুন' : 'Sign in with Google'}
            />
          </div>
          <p className="text-[11px] text-slate-400">
            {bn
              ? 'নিরাপত্তার জন্য আপনার অ্যাক্সেস টোকেন শুধুমাত্র এই ট্যাবের মেমোরিতে রাখা হয়।'
              : 'Your access token is held strictly in memory for this session and cleared on sign-out.'}
          </p>
        </div>
      </div>
    );
  }

  // ── Connected Workspace Hub ────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          {fbUser?.photoURL ? (
            <img
              src={fbUser.photoURL}
              alt={fbUser.displayName || 'Google'}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center text-sm font-bold">
              {(fbUser?.email || 'G')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {bn ? 'Google Workspace হাব' : 'Google Workspace'}
            </h1>
            <p className="text-xs text-slate-500 truncate">{fbUser?.email || 'Connected'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDisconnect}
          className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          {bn ? 'ডিসকানেক্ট' : 'Disconnect'}
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'contacts', label: bn ? 'কন্টাক্টস' : 'Contacts', icon: Users },
            { id: 'gmail', label: 'Gmail', icon: Mail },
            { id: 'chat', label: 'Google Chat', icon: MessageSquare },
            { id: 'picker', label: bn ? 'Drive পিকার' : 'Google Picker', icon: FolderOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                active
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── CONTACTS TAB ─────────────────────────────────────────────────── */}
      {subTab === 'contacts' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setContactsSource('contacts')}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    contactsSource === 'contacts'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {bn ? 'আমার কন্টাক্টস' : 'My Contacts'}
                </button>
                <button
                  type="button"
                  onClick={() => setContactsSource('other')}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    contactsSource === 'other'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {bn ? 'অন্যান্য' : 'Other'}
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contactsQuery}
                  onChange={(e) => setContactsQuery(e.target.value)}
                  placeholder={bn ? 'কন্টাক্ট খুঁজুন...' : 'Search contacts...'}
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadContacts(wsToken, contactsSource)}
                aria-label="Refresh contacts"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${contactsLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setShowAddContact(true)}
                className="px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {bn ? 'কন্টাক্ট যোগ' : 'Add Contact'}
              </button>
            </div>
          </div>

          {contactsError && (
            <div className="m-4 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg flex items-center justify-between gap-2">
              <span>{contactsError}</span>
              <button type="button" onClick={() => void loadContacts(wsToken, contactsSource)} className="underline">
                Retry
              </button>
            </div>
          )}

          {contactsLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {bn ? 'কোনো কন্টাক্ট পাওয়া যায়নি।' : 'No contacts found.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredContacts.map((c) => (
                <div key={c.resourceName || `${c.name}-${c.email}`} className="px-5 py-3.5 flex items-center gap-3">
                  {c.photoUrl ? (
                    <img src={c.photoUrl} alt={c.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-semibold shrink-0">
                      {c.name[0]?.toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{c.name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {[c.email, c.phone, c.organization].filter(Boolean).join(' · ') || 'No details'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {c.email && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setComposeForm({ to: c.email, subject: '', body: '' });
                            setSubTab('gmail');
                            setShowCompose(true);
                          }}
                          title="Send email"
                          className="p-2 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(c.email);
                            onToast(bn ? 'ইমেইল কপি হয়েছে।' : 'Email copied.');
                          }}
                          title="Copy email"
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    {c.source === 'contacts' && c.resourceName && (
                      <button
                        type="button"
                        onClick={() => requestDeleteContact(c)}
                        title="Delete contact"
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── GMAIL TAB ────────────────────────────────────────────────────── */}
      {subTab === 'gmail' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadEmails(wsToken, gmailQuery);
              }}
              className="flex items-center gap-2 flex-1 min-w-[200px] max-w-md"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={gmailQuery}
                  onChange={(e) => setGmailQuery(e.target.value)}
                  placeholder={bn ? 'ইমেইল খুঁজুন (উদা: is:unread)...' : 'Search Gmail (e.g. is:unread)...'}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                {bn ? 'খুঁজুন' : 'Search'}
              </button>
            </form>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadEmails(wsToken, gmailQuery)}
                aria-label="Refresh Gmail"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${emailsLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setComposeForm({ to: '', subject: '', body: '' });
                  setShowCompose(true);
                }}
                className="px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {bn ? 'নতুন ইমেইল' : 'Compose'}
              </button>
            </div>
          </div>

          {emailsError && (
            <div className="m-4 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg flex items-center justify-between">
              <span>{emailsError}</span>
              <button type="button" onClick={() => void loadEmails(wsToken, gmailQuery)} className="underline">
                Retry
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
            <div
              className={`lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 max-h-[540px] overflow-y-auto ${
                selectedEmail ? 'hidden lg:block' : 'block'
              }`}
            >
              {emailsLoading ? (
                <div className="p-4 space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : emails.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  {bn ? 'কোনো ইমেইল পাওয়া যায়নি।' : 'No messages found.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {emails.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void openEmailDetail(m)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                        selectedEmail?.id === m.id ? 'bg-sky-50 dark:bg-sky-950/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs truncate ${m.unread ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                          {m.from || 'Unknown'}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {m.date ? new Date(m.date).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <div className={`text-xs truncate mt-0.5 ${m.unread ? 'font-semibold text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'}`}>
                        {m.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">{m.snippet}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={`lg:col-span-7 p-5 ${selectedEmail ? 'block' : 'hidden lg:block'}`}>
              {emailDetailLoading ? (
                <div className="h-48 flex items-center justify-center text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : selectedEmail ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedEmail(null)}
                        className="lg:hidden mb-2 inline-flex items-center gap-1 text-xs text-sky-600"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Back
                      </button>
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 break-words">
                        {selectedEmail.subject}
                      </h2>
                      <p className="text-xs text-slate-500 mt-1 break-all">
                        From: {selectedEmail.from}
                      </p>
                      <p className="text-[11px] text-slate-400">{selectedEmail.date}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const match = selectedEmail.from.match(/<([^>]+)>/);
                          setComposeForm({
                            to: match ? match[1] : selectedEmail.from,
                            subject: selectedEmail.subject.startsWith('Re:') ? selectedEmail.subject : `Re: ${selectedEmail.subject}`,
                            body: '',
                          });
                          setShowCompose(true);
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg inline-flex items-center gap-1"
                      >
                        <Reply className="w-3.5 h-3.5" /> Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => requestTrashEmail(selectedEmail)}
                        className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                        title="Move to Trash"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words max-h-[380px] overflow-y-auto leading-relaxed">
                    {selectedEmail.bodyText}
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[260px] flex items-center justify-center text-sm text-slate-400">
                  {bn ? 'পড়তে একটি ইমেইল নির্বাচন করুন।' : 'Select an email to read.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── GOOGLE CHAT TAB ──────────────────────────────────────────────── */}
      {subTab === 'chat' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {bn ? 'Google Chat স্পেসসমূহ' : 'Google Chat Spaces'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {bn
                  ? 'শুধুমাত্র Business/Enterprise Google Workspace অ্যাকাউন্টের জন্য প্রযোজ্য।'
                  : 'Requires a Business/Enterprise Google Workspace account and configured Chat app.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadSpaces(wsToken)}
                aria-label="Refresh spaces"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${spacesLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setShowCreateSpace(true)}
                className="px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {bn ? 'নতুন স্পেস' : 'New Space'}
              </button>
            </div>
          </div>

          {chatError && (
            <div className="m-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2 text-xs text-amber-900 dark:text-amber-200">
              <div className="font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {bn ? 'Google Chat সেটআপ প্রয়োজন' : 'Google Chat Setup Required'}
              </div>
              <p className="text-amber-800 dark:text-amber-300">{chatError.message}</p>
              {chatError.isConfigOrAccount && (
                <div className="space-y-1.5 pt-1">
                  <p>
                    1. Google Chat API user authentication requires a <strong>Business or Enterprise Google Workspace</strong> account (consumer <code>@gmail.com</code> accounts are not supported).
                  </p>
                  <p>
                    2. Configure the Chat app (name, avatar, description) once in Google Cloud Console:{' '}
                    <a
                      href={CHAT_CONSOLE_CONFIG_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium inline-flex items-center gap-1 text-sky-700 dark:text-sky-400"
                    >
                      Open Google Chat API Configuration <ExternalLink className="w-3 h-3" />
                    </a>
                  </p>
                </div>
              )}
            </div>
          )}

          {!chatError && (
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-3 space-y-1">
                {spacesLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-11 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
                    ))}
                  </div>
                ) : spaces.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    {bn ? 'কোনো Google Chat স্পেস পাওয়া যায়নি।' : 'No Google Chat spaces found.'}
                  </div>
                ) : (
                  spaces.map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setActiveSpace(s)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                        activeSpace?.name === s.name
                          ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="truncate">{s.displayName}</div>
                      <div className="text-[10px] text-slate-400">{s.spaceType}</div>
                    </button>
                  ))
                )}
              </div>
              <div className="lg:col-span-8 flex flex-col">
                {activeSpace ? (
                  <>
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                      {activeSpace.displayName}
                    </div>
                    <div className="flex-1 p-4 space-y-2.5 max-h-[320px] overflow-y-auto">
                      {chatMessagesLoading ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                        </div>
                      ) : chatMessages.length === 0 ? (
                        <div className="text-center text-xs text-slate-400 py-8">
                          {bn ? 'এই স্পেসে এখনো কোনো মেসেজ নেই।' : 'No messages in this space yet.'}
                        </div>
                      ) : (
                        chatMessages.map((msg) => (
                          <div key={msg.name} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">{msg.senderName}</span>
                              <span className="text-slate-400">{msg.createTime ? new Date(msg.createTime).toLocaleString() : ''}</span>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{msg.text}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <form onSubmit={requestSendChatMsg} className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                      <input
                        type="text"
                        value={chatDraft}
                        onChange={(e) => setChatDraft(e.target.value)}
                        placeholder={bn ? 'মেসেজ লিখুন...' : 'Type a Google Chat message...'}
                        className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={!chatDraft.trim()}
                        className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" /> Send
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400 p-8">
                    {bn ? 'মেসেজ দেখতে একটি স্পেস নির্বাচন করুন।' : 'Select a Google Chat space to view messages.'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── GOOGLE PICKER TAB ────────────────────────────────────────────── */}
      {subTab === 'picker' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {bn ? 'Google Drive ফাইল পিকার' : 'Google Drive Picker'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {bn
                  ? 'Google Drive থেকে সরাসরি ফাইল বাছাই করুন এবং Chat House গ্রুপে শেয়ার করুন।'
                  : 'Select files directly from your Google Drive and share links into Chat House groups.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleOpenPicker()}
              disabled={pickerLoading}
              className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 transition-colors"
            >
              {pickerLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOpen className="w-4 h-4" />}
              {bn ? 'Google Drive থেকে ফাইল বাছাই করুন' : 'Pick File from Google Drive'}
            </button>
          </div>

          {pickerError && (
            <div className="px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
              {pickerError}
            </div>
          )}

          {pickedFiles.length === 0 ? (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
              {bn
                ? 'এখনো কোনো ফাইল বাছাই করা হয়নি। উপরের বাটনে ক্লিক করে Google Drive খুলুন।'
                : 'No files picked yet. Click the button above to open Google Drive Picker.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {pickedFiles.map((file) => (
                <div key={file.id} className="px-4 py-3 flex items-center gap-3">
                  {file.iconUrl ? (
                    <img src={file.iconUrl} alt="" className="w-5 h-5 shrink-0" />
                  ) : (
                    <FolderOpen className="w-5 h-5 text-sky-500 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{file.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{file.mimeType}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Open in Drive"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(file.url);
                        onToast(bn ? 'লিংক কপি হয়েছে!' : 'Drive link copied!');
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Copy link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void shareFileToChatHouse(file)}
                      className="px-2.5 py-1.5 text-[11px] font-medium bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 hover:bg-sky-100 rounded-lg inline-flex items-center gap-1"
                    >
                      <Share2 className="w-3 h-3" /> {bn ? 'গ্রুপে পাঠান' : 'Share to Group'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Contact Modal */}
      {showAddContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={requestCreateContact}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{bn ? 'নতুন Google কন্টাক্ট' : 'New Google Contact'}</h3>
              <button type="button" onClick={() => setShowAddContact(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <input
                type="text"
                required
                placeholder={bn ? 'প্রথম নাম *' : 'First Name *'}
                value={newContact.givenName}
                onChange={(e) => setNewContact((c) => ({ ...c, givenName: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="text"
                placeholder={bn ? 'শেষ নাম' : 'Last Name'}
                value={newContact.familyName}
                onChange={(e) => setNewContact((c) => ({ ...c, familyName: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="email"
                placeholder={bn ? 'ইমেইল' : 'Email'}
                value={newContact.email}
                onChange={(e) => setNewContact((c) => ({ ...c, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="tel"
                placeholder={bn ? 'ফোন নম্বর' : 'Phone'}
                value={newContact.phone}
                onChange={(e) => setNewContact((c) => ({ ...c, phone: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddContact(false)} className="px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg">
                Continue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Compose Gmail Modal */}
      {showCompose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={requestSendEmail}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{bn ? 'নতুন ইমেইল লিখুন' : 'Compose Gmail'}</h3>
              <button type="button" onClick={() => setShowCompose(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <input
                type="email"
                required
                placeholder="To (recipient@example.com)"
                value={composeForm.to}
                onChange={(e) => setComposeForm((f) => ({ ...f, to: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                type="text"
                placeholder="Subject"
                value={composeForm.subject}
                onChange={(e) => setComposeForm((f) => ({ ...f, subject: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <textarea
                rows={6}
                required
                placeholder={bn ? 'বার্তা লিখুন...' : 'Write your message...'}
                value={composeForm.body}
                onChange={(e) => setComposeForm((f) => ({ ...f, body: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg resize-none"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCompose(false)} className="px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg inline-flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" /> Review & Send
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Chat Space Modal */}
      {showCreateSpace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={requestCreateSpace}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{bn ? 'নতুন Google Chat স্পেস' : 'New Google Chat Space'}</h3>
              <button type="button" onClick={() => setShowCreateSpace(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <input
                type="text"
                required
                placeholder={bn ? 'স্পেসের নাম' : 'Space display name'}
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateSpace(false)} className="px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg">
                Continue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Explicit Confirmation Modal for ALL Mutating / Destructive Operations */}
      <ConfirmActionModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        detail={confirmState?.detail}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        busy={confirmBusy}
        onConfirm={() => void runConfirmed()}
        onCancel={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
      />
    </div>
  );
};
