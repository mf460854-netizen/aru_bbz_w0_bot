// Coins economy (global per person, not per group): wallet + bank, work, daily, games, pay, rob, leaderboard.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'economy.json');
let db = { users: {} };
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); db.users = db.users || {}; } catch (_) {}
let timer = null;
const save = () => { clearTimeout(timer); timer = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 800); };
const user = (id) => (db.users[id] = db.users[id] || { coins: 500, bank: 0, lastWork: 0, lastDaily: 0, lastRob: 0, streak: 0 });
const add = (id, n) => { const u = user(id); u.coins = Math.max(0, Math.round(u.coins + n)); save(); return u.coins; };
const fmt = (n) => Number(n || 0).toLocaleString('en-US');
const left = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const top = (n = 10) => Object.entries(db.users).map(([id, u]) => ({ id, total: u.coins + u.bank })).sort((a, b) => b.total - a.total).slice(0, n);

// the person a command points at: @mention, then the replied-to message, else null
const targetOf = (ctx) => {
  try {
    const { unwrap, contextInfo } = require('./message');
    const c = contextInfo(unwrap(ctx.msg.message)) || {};
    const j = (c.mentionedJid && c.mentionedJid[0]) || c.participant;
    return j ? String(j).split('@')[0].split(':')[0] : null;
  } catch (_) { return null; }
};
// "all" | "half" | number (also 1k / 2.5k)
const amountOf = (txt, max) => {
  const t = String(txt || '').toLowerCase().replace(/,/g, '');
  if (t === 'all') return max;
  if (t === 'half') return Math.floor(max / 2);
  const m = t.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
  if (!m) return 0;
  return Math.floor(parseFloat(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : 1));
};
module.exports = { user, add, fmt, left, rnd, top, targetOf, amountOf, save };
