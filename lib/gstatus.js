// Group status (the "status" a group shows at the top of its chat) — works for text, image, video and audio.
// Uses the same raw message WhatsApp expects: groupStatusMessageV2 { message: <normal message> }.
const media = require('./media');

const COLORS = { red: 0xffe53935, blue: 0xff1e88e5, green: 0xff43a047, yellow: 0xfffdd835, purple: 0xff8e24aa, pink: 0xffec407a, orange: 0xfffb8c00, black: 0xff000000, teal: 0xff00897b, white: 0xffffffff };
const randomColor = () => { const keys = Object.keys(COLORS); return COLORS[keys[Math.floor(Math.random() * keys.length)]]; };
const pending = new Map();

const lib = async () => { const mod = await import('@whiskeysockets/baileys'); return { ...(mod.default || {}), ...mod }; };

// post(sock, groupJid, { text, color, file })  file = { buffer, type: 'image'|'video'|'audio', caption, mimetype, ptt }
const post = async (sock, groupJid, { text = '', color, file } = {}) => {
  const lock = `${groupJid}|${file ? file.type : 'text'}|${String(text).trim()}`;
  if (pending.has(lock)) throw new Error('একই group status ইতিমধ্যে publish হচ্ছে');
  pending.set(lock, Date.now());
  try {
  const b = await lib();
  let inner;
  if (file && ['image', 'video', 'audio'].includes(file.type)) {
    const opts = file.type === 'image' ? { image: file.buffer, caption: text || file.caption || '' }
      : file.type === 'video' ? { video: file.buffer, caption: text || file.caption || '' }
        : { audio: file.buffer, mimetype: file.mimetype || 'audio/mp4', ptt: Boolean(file.ptt) };
    const upload = sock.waUploadToServer;
    if (typeof upload !== 'function') throw new Error('Baileys media upload method unavailable');
    const prepared = await b.prepareWAMessageMedia(opts, { upload: upload.bind(sock) });
    inner = file.type === 'image' ? { imageMessage: prepared.imageMessage }
      : file.type === 'video' ? { videoMessage: prepared.videoMessage }
        : { audioMessage: prepared.audioMessage };
  } else {
    if (!text) throw new Error('empty status');
    inner = { extendedTextMessage: { text, backgroundArgb: color || randomColor(), font: 2 } };
  }
  const messageSecret = require('crypto').randomBytes(32);
  const author = String(sock.user?.lid || sock.user?.id || '').replace(/:\d+@/, '@');
  for (const key of ['imageMessage', 'videoMessage', 'audioMessage']) {
    if (!inner[key]) continue;
    inner[key].contextInfo = { ...(inner[key].contextInfo || {}), isGroupStatus: true,
      statusAttributions: author ? [{ type: b.proto.StatusAttribution.Type.GROUP_STATUS, groupStatus: { authorJid: author } }] : [],
      featureEligibilities: { canReceiveMultiReact: true } };
  }
  const messageContextInfo = { messageSecret };
  const full = b.generateWAMessageFromContent(groupJid, b.proto.Message.fromObject({ messageContextInfo, groupStatusMessageV2: { message: { ...inner, messageContextInfo } } }), { userJid: sock.user?.id });
  await sock.relayMessage(groupJid, full.message, { messageId: full.key.id });
  return full.key.id;
  } finally {
    pending.delete(lock);
  }
};

// the media of the message (or of the message it replies to)
const pickMedia = async (ctx) => {
  let file = await media.fromMessage(ctx.msg.message);
  if (!file || !['image', 'video', 'audio'].includes(file.type)) file = await media.downloadQuoted(ctx.sock, ctx.msg);
  return file && ['image', 'video', 'audio'].includes(file.type) ? file : null;
};

module.exports = { post, pickMedia, COLORS };
