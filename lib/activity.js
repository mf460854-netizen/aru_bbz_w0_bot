// Counts EVERY group message per member (not only commands) for .top / .myrank / .groupstats.
//   g.activity[num]        all-time count
//   g.daily[YYYY-MM-DD][num]  last 30 days
//   g.names[num]           last seen display name
// Saved to disk at most every 20s per session (so a busy group never hammers the disk).
const store = require('./store');
const { num } = require('./util');

const dirty = new Set();
const day = (d = new Date()) => d.toISOString().slice(0, 10);

const record = (sid, msg) => {
  const key = msg.key;
  if (!key || key.fromMe || !key.remoteJid || !key.remoteJid.endsWith('@g.us') || !key.participant) return;
  const g = store.group(sid, key.remoteJid);
  const n = num(key.participant);
  g.activity = g.activity || {};
  g.activity[n] = (g.activity[n] || 0) + 1;
  g.daily = g.daily || {};
  const today = (g.daily[day()] = g.daily[day()] || {});
  today[n] = (today[n] || 0) + 1;
  g.names = g.names || {};
  if (msg.pushName) g.names[n] = String(msg.pushName).slice(0, 30);
  // keep only the last 30 days
  const keys = Object.keys(g.daily);
  if (keys.length > 30) keys.sort().slice(0, keys.length - 30).forEach((k) => delete g.daily[k]);
  dirty.add(sid);
};

setInterval(() => { for (const sid of dirty) store.save(sid); dirty.clear(); }, 20000).unref();

// ranking for a period: 'today' | 'week' | 'all'  ->  Map(memberNumber -> count)
const counts = (g, period = 'all') => {
  if (period === 'all') return new Map(Object.entries(g.activity || {}));
  const days = period === 'today' ? 1 : 7;
  const out = new Map();
  const keys = Object.keys(g.daily || {}).sort().slice(-days);
  // "today" means the current date only
  for (const k of keys) {
    if (period === 'today' && k !== day()) continue;
    for (const [n, c] of Object.entries(g.daily[k])) out.set(n, (out.get(n) || 0) + c);
  }
  return out;
};

module.exports = { record, counts, day };
