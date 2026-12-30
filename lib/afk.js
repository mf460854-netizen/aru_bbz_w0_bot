// .afk <reason> — "I'm away". While away, anyone who tags / replies to that member gets an automatic notice,
// and when the member writes again the bot says welcome back with the time spent away.
const store = require('./store');
const theme = require('./theme');
const { num } = require('./util');

const state = (sid) => { const db = store.load(sid); db.afk = db.afk || {}; return db.afk; }; // number -> { reason, since }

const set = (sid, who, reason) => { state(sid)[num(who)] = { reason: String(reason || '').slice(0, 120), since: Date.now() }; store.save(sid); };
const clear = (sid, who) => { delete state(sid)[num(who)]; store.save(sid); };

const ago = (ms) => {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return `${m} ᴍɪɴ`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} ʜ ${m % 60} ᴍ` : `${Math.floor(h / 24)} ᴅ ${h % 24} ʜ`;
};

const ctxInfo = (msg) => {
  const m = msg.message || {};
  const inner = (m.ephemeralMessage && m.ephemeralMessage.message) || m;
  const node = inner.extendedTextMessage || inner.imageMessage || inner.videoMessage || {};
  return node.contextInfo || null;
};

// returns true when it sent something
const onMessage = async (sock, msg, sid, text) => {
  const list = state(sid);
  if (!Object.keys(list).length || msg.key.fromMe) return false;
  const jid = msg.key.remoteJid;
  const sender = msg.key.participant;
  let sent = false;

  // 1) the away member writes again (but not the .afk command itself)
  const me = list[num(sender)];
  if (me && !/^[.!/#]afk\b/i.test(text || '')) {
    clear(sid, sender);
    await sock.sendMessage(jid, { text: theme.box('👋 ᴡᴇʟᴄᴏᴍᴇ ʙᴀᴄᴋ', [`@${num(sender)}`, `ᴀᴡᴀʏ ꜰᴏʀ : ${ago(Date.now() - me.since)}`, '', 'ᴋᴏᴛʜᴀʏ ɢᴇʟɪ ʀᴇ ʙʜᴀɪ? 😂']), mentions: [sender] }, { quoted: msg }).catch(() => {});
    sent = true;
  }

  // 2) somebody tags / replies to an away member
  const info = ctxInfo(msg);
  const targets = new Set([...(info && info.mentionedJid ? info.mentionedJid : []), ...(info && info.participant ? [info.participant] : [])].map(num));
  for (const n of targets) {
    const a = list[n];
    if (!a || n === num(sender)) continue;
    await sock.sendMessage(jid, { text: theme.box('💤 ᴀғᴋ', [`@${n} ᴇᴋʜᴏɴ ᴀᴡᴀʏ ᴀᴄʜᴇ`, `ʀᴇᴀsᴏɴ : ${a.reason || '—'}`, `sɪɴᴄᴇ : ${ago(Date.now() - a.since)}`, '', 'ᴅᴀᴋᴀᴅᴀᴋɪ ᴋᴏʀᴏ ɴᴀ, ᴜɴɪ ɪɴʙᴏx ᴇ ғɪʀʙᴇɴ 😴']), mentions: [`${n}@s.whatsapp.net`] }, { quoted: msg }).catch(() => {});
    sent = true;
  }
  return sent;
};

module.exports = { set, clear, state, onMessage, ago };
