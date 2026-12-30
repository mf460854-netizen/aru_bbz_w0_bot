// .vv  — reply to a view-once photo / video / voice: the bot opens it in the SAME chat.
//        (no reply = the latest view-once received in this chat)
// .vv2 — same, but silently into the bot's OWN chat (nothing shows in the group).
// Ported from VELOX-MD: every incoming view-once is noted (lib/vvstore.js) the moment it arrives, and the bot
// logs in as an Android companion (lib/waIdentity.js) — that is what makes WhatsApp deliver the media.
const config = require('../config');
const theme = require('../lib/theme');
const vv = require('../lib/vvstore');
const media = require('../lib/media');
const { unwrap, contextInfo } = require('../lib/message');
const { num } = require('../lib/util');

const NO_MEDIA = [
  'ᴡʜᴀᴛsᴀᴘᴘ ᴅɪᴅ ɴᴏᴛ ɢɪᴠᴇ ᴛʜɪs ᴠɪᴇᴡ-ᴏɴᴄᴇ ᴛᴏ ᴛʜᴇ ʙᴏᴛ 😭',
  '• ɪᴛ ᴍᴜsᴛ ᴄᴏᴍᴇ ғʀᴏᴍ ᴀɴᴏᴛʜᴇʀ ɴᴜᴍʙᴇʀ',
  '• ʙᴏᴛ ᴍᴜsᴛ ʙᴇ ᴏɴʟɪɴᴇ ᴡʜᴇɴ ɪᴛ ᴀʀʀɪᴠᴇs',
  '• ᴅᴏɴ’ᴛ ᴏᴘᴇɴ ɪᴛ ʙᴇғᴏʀᴇ ʏᴏᴜ ʀᴇᴘʟʏ',
  '• ʀᴇsᴛᴀʀᴛ ᴏɴᴄᴇ ᴀғᴛᴇʀ ᴘᴀɪʀɪɴɢ (ᴀɴᴅʀᴏɪᴅ ɪᴅᴇɴᴛɪᴛʏ)'
];

const MEDIA_KEYS = new Set(['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage']);

// who may use it: owner / the bot's own number
const allowed = (ctx) => {
  if (ctx.isOwner) return true;
  const ids = [ctx.sender, ctx.msg.key.participantAlt].filter(Boolean).map(num);
  return Boolean(config.owner.number) && ids.includes(config.owner.number);
};

// -> { type:'imageMessage', content } from (1) the quoted copy, (2) the note saved on arrival, (3) the last one of the chat
const locate = (ctx) => {
  const info = contextInfo(unwrap(ctx.msg.message));
  const q = info && info.quotedMessage;
  if (q) {
    const inQuote = vv.findViewOnce(q);
    if (inQuote && vv.hasMediaKey(inQuote.content)) return inQuote;
    const saved = vv.getViewOnce(ctx.sessionId, info.stanzaId);
    if (saved) return saved;
    // the quoted message IS a view-once but WhatsApp stripped its key from the quote -> use the latest one saved in this chat
    if (inQuote) { const lastOne = vv.lastViewOnce(ctx.sessionId, ctx.jid); if (lastOne) return lastOne; }
    // plain (non view-once) media in the reply: still open it
    const m = unwrap(q);
    for (const k of MEDIA_KEYS) if (m[k] && vv.hasMediaKey(m[k])) return { type: k, content: m[k] };
    const e = new Error('NO_MEDIA'); throw e;
  }
  const last = vv.lastViewOnce(ctx.sessionId, ctx.jid);
  if (last) return last;
  const e = new Error('NO_REPLY'); throw e;
};

const download = async (found) => {
  const mod = await import('@whiskeysockets/baileys');
  const dl = mod.downloadContentFromMessage || (mod.default && mod.default.downloadContentFromMessage);
  const stream = await dl(found.content, found.type.replace(/Message$/, ''));
  const chunks = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  const data = Buffer.concat(chunks);
  if (!data.length) throw new Error('EMPTY');
  return data;
};

// a short note printed with every opened view-once: who sent it, what it is, when it was opened
const noteOf = (ctx, found, silent) => {
  const info = contextInfo(unwrap(ctx.msg.message)) || {};
  const from = String(info.participant || ctx.jid || '').split('@')[0].split(':')[0];
  const kind = { imageMessage: '📷 photo', videoMessage: '🎬 video', audioMessage: '🎤 voice', documentMessage: '📄 file' }[found.type] || '📎 media';
  const secs = Number(found.content && found.content.seconds) || 0;
  const bytes = Number(found.content && found.content.fileLength) || 0;
  const where = ctx.isGroup ? '👥 ' + ctx.jid.split('@')[0] : '💬 private';
  return `\n\n┏━━━ 📝 ɴᴏᴛᴇ ━━━\n┃ 👤 ғʀᴏᴍ : +${from}\n┃ ${kind}${secs ? ' • ' + secs + 's' : ''}${bytes ? ' • ' + (bytes / 1048576).toFixed(2) + ' MB' : ''}\n┃ ${where}\n┃ 🕒 ${new Date().toLocaleString()}\n┃ 🔓 ᴏᴘᴇɴᴇᴅ ʙʏ : +${num(ctx.sender)}${silent ? '\n┃ 🤫 sɪʟᴇɴᴛ (.ᴠᴠ2)' : ''}\n┗━━━━━━━━━━━━━━`;
};

const build = (found, data, note = '') => {
  const c = found.content;
  const caption = (c.caption || '') + note;
  if (found.type === 'imageMessage') return { image: data, caption };
  if (found.type === 'videoMessage') return { video: data, caption, mimetype: c.mimetype || 'video/mp4' };
  if (found.type === 'audioMessage') return { audio: data, _note: note, mimetype: c.mimetype || 'audio/ogg; codecs=opus', ptt: Boolean(c.ptt) };
  return { document: data, mimetype: c.mimetype || 'application/octet-stream', fileName: c.fileName || 'view-once-file', caption };
};

const react = (ctx, e) => ctx.sock.sendMessage(ctx.jid, { react: { text: e, key: ctx.msg.key } }).catch(() => {});

const run = async (ctx, silent) => {
  if (!allowed(ctx)) {
    if (!silent) ctx.send({ text: theme.denyCard('owner', ctx.sender), mentions: [ctx.sender] });
    return;
  }
  try {
    if (!silent) await react(ctx, '⏳');
    const found = locate(ctx);
    const note = noteOf(ctx, found, silent);
    const out = build(found, await download(found), note);
    if (silent) {
      const self = ctx.sock.user && ctx.sock.user.id ? `${num(ctx.sock.user.id)}@s.whatsapp.net` : ctx.jid;
      const extra = out._note; delete out._note;
      await ctx.sock.sendMessage(self, out);
      if (extra) await ctx.sock.sendMessage(self, { text: extra.trim() });
    } else {
      const extra = out._note; delete out._note;
      await ctx.sock.sendMessage(ctx.jid, out, { quoted: ctx.msg });
      if (extra) await ctx.sock.sendMessage(ctx.jid, { text: extra.trim() });
      await react(ctx, '✅');
    }
  } catch (error) {
    if (silent) return console.error('[vv2]', error.message);
    await react(ctx, '❌');
    const text = error.message === 'NO_REPLY'
      ? theme.usageCard(`ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴠɪᴇᴡ-ᴏɴᴄᴇ ᴡɪᴛʜ ${ctx.prefix}ᴠᴠ`)
      : theme.box('❌ ᴠɪᴇᴡ-ᴏɴᴄᴇ ғᴀɪʟᴇᴅ', error.message === 'NO_MEDIA' ? NO_MEDIA : ['ᴄᴏᴜʟᴅ ɴᴏᴛ ᴏᴘᴇɴ ɪᴛ 😵', error.message]);
    await ctx.send({ text });
  }
};

module.exports = { name: 'vv', alias: ['viewonce', 'rvo'], category: 'media', description: 'open a view-once photo / video / voice', run: (ctx) => run(ctx, false), runSilent: (ctx) => run(ctx, true) };
