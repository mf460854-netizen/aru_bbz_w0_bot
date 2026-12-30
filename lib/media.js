// Media download helpers (sticker / take / gif / toimg / statussave / vv).
// NOTE: Baileys has NO `sock.downloadMediaMessage` — the old code always failed.
// We use downloadContentFromMessage() from the library instead (works for view-once too).
const { unwrap, isViewOnce, contextInfo } = require('./message');

const TYPES = {
  imageMessage: 'image',
  videoMessage: 'video',
  stickerMessage: 'sticker',
  audioMessage: 'audio',
  documentMessage: 'document'
};

// 'image' | 'video' | 'sticker' | 'audio' | 'document' | null  (for an already-unwrapped message)
const detect = (m = {}) => {
  for (const key of Object.keys(TYPES)) if (m[key]) return TYPES[key];
  return null;
};

const toBuffer = async (stream) => {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
};

// download one media message (any wrapper) -> { buffer, type, mimetype, caption, ptt, seconds, viewOnce } | null
const fromMessage = async (message) => {
  const m = unwrap(message);
  const type = detect(m);
  if (!type) return null;
  const node = m[`${type}Message`];
  try {
    const mod = await import('@whiskeysockets/baileys');
    const download = mod.downloadContentFromMessage || mod.default?.downloadContentFromMessage;
    const stream = await download(node, type);
    const buffer = await toBuffer(stream);
    if (!buffer || !buffer.length) return null;
    return {
      buffer,
      type,
      mimetype: node.mimetype || '',
      caption: node.caption || '',
      ptt: Boolean(node.ptt),
      seconds: node.seconds || 0,
      viewOnce: isViewOnce(message)
    };
  } catch (error) {
    console.error('[media]', error.message);
    return null;
  }
};

// the message that was replied to (null when there is no reply / no media)
const downloadQuoted = async (sock, msg) => {
  const q = contextInfo(unwrap(msg?.message));
  if (!q?.quotedMessage) return null;
  return fromMessage(q.quotedMessage);
};

/* ---------- view-once memory ----------
   A view-once message is downloaded the moment it arrives and kept for a while,
   so `.vv` still works even if WhatsApp strips the media from the quoted copy. */
const MAX_ITEMS = 40;
const MAX_BYTES = 40 * 1024 * 1024; // per file
const TTL = 6 * 60 * 60 * 1000;
const vault = new Map();

const remember = async (msg) => {
  try {
    const id = msg?.key?.id;
    if (!id || !msg.message || !isViewOnce(msg.message) || vault.has(id)) return;
    const item = await fromMessage(msg.message);
    if (!item || item.buffer.length > MAX_BYTES) return;
    vault.set(id, { ...item, at: Date.now() });
    while (vault.size > MAX_ITEMS) vault.delete(vault.keys().next().value);
  } catch (_) {}
};

const recall = (id) => {
  const hit = id ? vault.get(id) : null;
  if (!hit) return null;
  if (Date.now() - hit.at > TTL) { vault.delete(id); return null; }
  return hit;
};

module.exports = { downloadQuoted, fromMessage, detect, remember, recall };
