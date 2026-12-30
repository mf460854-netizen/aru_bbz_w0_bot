// Level / XP system. Every group message earns a bit of XP (separate from lib/activity.js, which only counts totals).
//   level = floor(sqrt(xp / 10))   ->   100 xp = lvl 3, 400 xp = lvl 6, 1000 xp = lvl 10 ...
const store = require('./store');

const data = (sid, jid) => { const g = store.group(sid, jid); g.xp = g.xp || {}; return g.xp; };
const levelOf = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 10));
const xpForLevel = (lvl) => Math.ceil((lvl * lvl) * 10);

const add = (sid, jid, who, amount) => {
  const d = data(sid, jid);
  const row = (d[who] = d[who] || { xp: 0, lastDaily: 0 });
  const before = levelOf(row.xp);
  row.xp += amount;
  const after = levelOf(row.xp);
  store.save(sid);
  return { leveledUp: after > before, level: after, xp: row.xp };
};

// one message = 2-5 XP, at most once every 8 seconds per person (no XP farming by spamming)
const cooldown = new Map();
const onMessage = (sid, jid, who) => {
  const k = `${sid}|${jid}|${who}`;
  const now = Date.now();
  if (now - (cooldown.get(k) || 0) < 8000) return null;
  cooldown.set(k, now);
  return add(sid, jid, who, 2 + Math.floor(Math.random() * 4));
};

const daily = (sid, jid, who) => {
  const d = data(sid, jid);
  const row = (d[who] = d[who] || { xp: 0, lastDaily: 0 });
  const now = Date.now();
  if (now - row.lastDaily < 20 * 3600 * 1000) return { ok: false, waitMs: 20 * 3600 * 1000 - (now - row.lastDaily) };
  row.lastDaily = now;
  const bonus = 40 + Math.floor(Math.random() * 61); // 40-100
  const r = add(sid, jid, who, bonus);
  return { ok: true, bonus, ...r };
};

const info = (sid, jid, who) => {
  const row = data(sid, jid)[who] || { xp: 0 };
  const level = levelOf(row.xp);
  const curFloor = xpForLevel(level), nextFloor = xpForLevel(level + 1);
  return { xp: row.xp, level, into: row.xp - curFloor, need: nextFloor - curFloor };
};

const leaderboard = (sid, jid, limit = 10) => Object.entries(data(sid, jid)).map(([who, r]) => ({ who, xp: r.xp, level: levelOf(r.xp) })).sort((a, b) => b.xp - a.xp).slice(0, limit);

module.exports = { onMessage, add, daily, info, leaderboard, levelOf, xpForLevel };
