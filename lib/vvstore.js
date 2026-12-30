// lib/vvStore.js — remembers the media keys of incoming view-once messages.
//
// When someone replies ".vv" WhatsApp often puts an EMPTY copy of the view-once
// in the reply (no mediaKey), so the old .vv had nothing to download. The bot now
// notes every view-once the moment it arrives; .vv falls back to that note.
// Only the small key/url record is kept (not the photo itself), for 7 days,
// in memory + data/viewonce.json so a restart does not lose it.
const fs = require("fs");
const path = require("path");
// same format as baileys' BufferJSON (kept local so this file never needs the ESM-only package)
const BJ = {
  replacer: (k, value) => {
    if (value && (value instanceof Uint8Array || value.type === 'Buffer' || (value.buffer instanceof ArrayBuffer && typeof value.byteLength === 'number'))) {
      return { type: 'Buffer', data: Buffer.from(value.data || value).toString('base64') };
    }
    return value;
  },
  reviver: (k, value) => {
    if (value && typeof value === 'object' && value.type === 'Buffer' && typeof value.data === 'string') return Buffer.from(value.data, 'base64');
    if (value && typeof value === 'object' && value.type === 'Buffer' && Array.isArray(value.data)) return Buffer.from(value.data);
    return value;
  }
};
const loadBJ = () => BJ;

const MEDIA_TYPES = ["imageMessage", "videoMessage", "audioMessage", "documentMessage"];
const WRAPPERS = [
  "viewOnceMessage", "viewOnceMessageV2", "viewOnceMessageV2Extension",
  "ephemeralMessage", "documentWithCaptionMessage", "deviceSentMessage",
];
const TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ITEMS = 500;
const FILE = path.join(process.cwd(), "data", "viewonce.json");

const store = new Map(); // `${session}:${msgId}` -> { type, content, chat, sender, t }
const lastByChat = new Map(); // `${session}:${chat}` -> msgId
let loaded = false;
let saveTimer = null;

/** Find view-once media inside any raw message / quoted message node. */
function findViewOnce(node, depth = 0, insideViewOnce = false) {
  if (!node || typeof node !== "object" || depth > 8) return null;
  for (const type of MEDIA_TYPES) {
    const c = node[type];
    if (c && typeof c === "object" && (insideViewOnce || c.viewOnce === true)) return { type, content: c };
  }
  for (const w of WRAPPERS) {
    const inner = node[w]?.message;
    if (inner) {
      const hit = findViewOnce(inner, depth + 1, insideViewOnce || w.startsWith("viewOnce"));
      if (hit) return hit;
    }
  }
  return null;
}

const hasMediaKey = (c) => !!(c && c.mediaKey && (c.directPath || c.url));

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const obj = JSON.parse(fs.readFileSync(FILE, "utf8"), loadBJ().reviver);
    const now = Date.now();
    for (const [k, v] of Object.entries(obj.items || {})) if (v?.t && now - v.t < TTL_MS) store.set(k, v);
    for (const [k, v] of Object.entries(obj.last || {})) if (store.has(`${k.split(":")[0]}:${v}`)) lastByChat.set(k, v);
  } catch {}
}
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      const data = { items: Object.fromEntries(store), last: Object.fromEntries(lastByChat) };
      fs.writeFileSync(FILE + ".tmp", JSON.stringify(data, loadBJ().replacer));
      fs.renameSync(FILE + ".tmp", FILE);
    } catch (e) {
      console.error("[vvStore] save failed:", e?.message || e);
    }
  }, 1500);
  saveTimer.unref?.();
}
function prune() {
  const now = Date.now();
  for (const [k, v] of store) if (now - v.t > TTL_MS) store.delete(k);
  while (store.size > MAX_ITEMS) store.delete(store.keys().next().value);
}

/** Called for every incoming raw message. Returns true if a view-once was noted. */
function rememberViewOnce(session, raw) {
  try {
    const id = raw?.key?.id;
    if (!id || !raw.message) return false;
    const hit = findViewOnce(raw.message);
    if (!hit || !hasMediaKey(hit.content)) return false;
    load();
    const chat = raw.key.remoteJid || "";
    store.set(`${session}:${id}`, {
      type: hit.type,
      content: hit.content,
      chat,
      sender: raw.key.participant || raw.key.participantAlt || chat,
      t: Date.now(),
    });
    lastByChat.set(`${session}:${chat}`, id);
    prune();
    scheduleSave();
    return true;
  } catch {
    return false;
  }
}

function getViewOnce(session, id) {
  load();
  const v = id ? store.get(`${session}:${id}`) : null;
  return v && Date.now() - v.t < TTL_MS ? v : null;
}

function lastViewOnce(session, chat) {
  load();
  return getViewOnce(session, lastByChat.get(`${session}:${chat}`));
}

function vvStoreSize() {
  load();
  return store.size;
}

module.exports = { findViewOnce, hasMediaKey, rememberViewOnce, getViewOnce, lastViewOnce, vvStoreSize };
