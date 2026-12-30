// Premium system: redeem codes give a USER or a whole GROUP premium for N days.
// Which commands are premium-only is chosen by the owner:  .premiumcmd add imagine aivoice ...
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const FILE = path.join(__dirname, '..', 'data', 'premium.json');
let db = { users: {}, groups: {}, codes: {}, cmds: [] };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
let t = null;
const save = () => { clearTimeout(t); t = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 500); };
const num = (j) => String(j || '').split('@')[0].split(':')[0];
const DAY = 86400000;

const isUser = (n) => (db.users[num(n)] || 0) > Date.now();
const isGroup = (j) => (db.groups[j] || 0) > Date.now();
const required = (cmd) => db.cmds.includes(cmd);
const allowed = (ctx) => isUser(ctx.sender) || (ctx.isGroup && isGroup(ctx.jid));

const makeCode = () => 'PRM-' + crypto.randomBytes(2).toString('hex').toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
const gen = (days, type = 'user', count = 1, by = '') => {
  const out = [];
  for (let i = 0; i < Math.min(count, 20); i++) { const c = makeCode(); db.codes[c] = { days, type, by, at: Date.now(), used: null }; out.push(c); }
  save(); return out;
};
const extend = (bag, key, days) => { const base = Math.max(bag[key] || 0, Date.now()); bag[key] = base + days * DAY; return bag[key]; };
const redeem = (code, ctx) => {
  const c = db.codes[String(code || '').trim().toUpperCase()];
  if (!c) return { ok: false, why: 'invalid code' };
  if (c.used) return { ok: false, why: 'this code was already used' };
  if (c.type === 'group' && !ctx.isGroup) return { ok: false, why: 'this is a GROUP code — redeem it inside the group' };
  const until = c.type === 'group' ? extend(db.groups, ctx.jid, c.days) : extend(db.users, num(ctx.sender), c.days);
  c.used = { by: num(ctx.sender), at: Date.now(), where: ctx.isGroup ? ctx.jid : 'dm' };
  save(); return { ok: true, type: c.type, days: c.days, until };
};
const grant = (target, days) => { const bag = String(target).includes('@g.us') ? db.groups : db.users; const k = bag === db.groups ? target : num(target); const u = extend(bag, k, days); save(); return u; };
const revoke = (target) => { const g = String(target).includes('@g.us'); const k = g ? target : num(target); const had = Boolean((g ? db.groups : db.users)[k]); delete (g ? db.groups : db.users)[k]; save(); return had; };
const cmds = (op, names) => { if (op === 'add') db.cmds = [...new Set([...db.cmds, ...names])]; else if (op === 'remove') db.cmds = db.cmds.filter((x) => !names.includes(x)); save(); return db.cmds; };
const leftText = (until) => { const d = Math.ceil((until - Date.now()) / DAY); return d > 0 ? `${d} day${d > 1 ? 's' : ''}` : 'expired'; };
const info = () => ({ users: Object.keys(db.users).filter((k) => db.users[k] > Date.now()).length, groups: Object.keys(db.groups).filter((k) => db.groups[k] > Date.now()).length,
  freeCodes: Object.entries(db.codes).filter(([, c]) => !c.used).map(([k, c]) => ({ code: k, days: c.days, type: c.type })), cmds: db.cmds });
module.exports = { isUser, isGroup, required, allowed, gen, redeem, grant, revoke, cmds, info, leftText, db: () => db };
