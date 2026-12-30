// Reminders: ".remind 10m drink water" → the bot tags you when the time is up. Survives restarts (saved per session).
const store = require('./store');
const theme = require('./theme');
const { num } = require('./util');

const timers = new Map();
const list = (sid) => { const db = store.load(sid); db.reminders = db.reminders || []; return db.reminders; };

const parseDuration = (s) => {
  const m = String(s || '').trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(s|sec|m|min|h|hr|d|day)s?$/);
  if (!m) return 0;
  const v = Number(m[1]);
  return Math.round(v * ({ s: 1, sec: 1, m: 60, min: 60, h: 3600, hr: 3600, d: 86400, day: 86400 }[m[2]]) * 1000);
};

const fire = async (sock, sid, r) => {
  timers.delete(r.id);
  const arr = list(sid); const i = arr.findIndex((x) => x.id === r.id); if (i >= 0) { arr.splice(i, 1); store.save(sid); }
  try { await sock.sendMessage(r.jid, { text: theme.box('⏰ ʀᴇᴍɪɴᴅᴇʀ', [`@${num(r.who)}`, r.text, '', 'ᴛᴏʀ ᴊᴏɴɴᴏ ᴋᴀᴋᴀsʜɪ ᴍᴏɴᴇ ʀᴀᴋʜᴇsɪʟ! 🥷⏰']), mentions: [r.who] }); } catch (_) { /* chat gone */ }
};

const schedule = (sock, sid, r) => {
  const wait = Math.max(0, r.at - Date.now());
  // setTimeout max is ~24.8 days
  timers.set(r.id, setTimeout(() => (wait > 2 ** 31 - 1 ? schedule(sock, sid, r) : fire(sock, sid, r)), Math.min(wait, 2 ** 31 - 1)));
};

const add = (sock, sid, jid, who, ms, text) => {
  const r = { id: `${Date.now()}${Math.floor(Math.random() * 1000)}`, jid, who, at: Date.now() + ms, text: String(text).slice(0, 300) };
  list(sid).push(r); store.save(sid); schedule(sock, sid, r);
  return r;
};

// call once when a session connects
const resume = (sock, sid) => { for (const r of list(sid)) if (!timers.has(r.id)) schedule(sock, sid, r); };

module.exports = { add, resume, parseDuration, list };
