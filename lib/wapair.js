// Pair + connect a new WhatsApp number straight from WhatsApp (the Telegram /pair keeps working).
//   .pair <number>   normal text version      .pair2 <number>   premium in-chat web view
// Only in a PRIVATE chat (a pairing code must never be shown to a group).
const fs = require('fs');
const path = require('path');
const wa = require('./whatsapp');
const sessions = require('./sessions');
const phone = require('./phone');

const FILE = path.join(__dirname, '..', 'data', 'wapair.json');
const CODE_WAIT_MS = 45000;   // max wait for WhatsApp to return a code
const CODE_TTL_MS = 60000;    // how long the code is shown as valid
const GRACE_MS = 90000;       // code typed just before expiry, still logging in (slow networks need more room)
const MIN_SHOW_MS = 8000;     // never show a code with less than this left — request a fresh one instead
const COOLDOWN_MS = 45000;    // per requester (owners are exempt)

let db = { mode: String(process.env.WA_PAIR || 'public').toLowerCase(), by: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch (_) {}
let saver = null;
const save = () => { clearTimeout(saver); saver = setTimeout(() => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (_) {} }, 400); };

const flows = new Map();      // number -> flow
const last = new Map();       // requester -> timestamp
const num = (j) => String(j || '').split('@')[0].split(':')[0];

const mode = () => (['public', 'owner', 'off'].includes(db.mode) ? db.mode : 'public');
const setMode = (m) => { db.mode = m; save(); };
const requesterOf = (number) => db.by[number] || null;
const maxSessions = () => Number(process.env.WA_PAIR_MAX || 50);

const finish = (flow) => { if (flow.done) return false; flow.done = true; clearTimeout(flow.timer); if (flows.get(flow.id) === flow) flows.delete(flow.id); return true; };
const expire = async (flow, reason) => {
  if (!finish(flow)) return;
  try { await wa.disconnect(flow.id); } catch (_) {}
  sessions.remove(flow.id);
  flow.on(reason, { number: flow.id });
};
const succeed = (flow) => { if (!finish(flow)) return; flow.connected = true; flow.on('connected', { number: flow.id }); };
const onTimeout = (flow) => {
  if (wa.isLinking(flow.id)) { flow.timer = setTimeout(() => onTimeout(flow), GRACE_MS); return; } // still logging in — keep waiting
  expire(flow, 'expired');
};

// on(event, data): 'loading' | 'code' {code, ttl} | 'connected' | 'expired' | 'failed'
const start = async ({ raw, requester, isOwner, on }) => {
  const m = mode();
  if (m === 'off') return { ok: false, reason: 'off' };
  if (m === 'owner' && !isOwner) return { ok: false, reason: 'owner' };
  const number = phone.normalize(raw);
  if (!number) return { ok: false, reason: 'invalid' };
  if (wa.isConnected(number)) return { ok: false, reason: 'connected', number };
  const who = num(requester);
  if (!isOwner) {
    const wait = COOLDOWN_MS - (Date.now() - (last.get(who) || 0));
    if (wait > 0) return { ok: false, reason: 'cooldown', wait: Math.ceil(wait / 1000) };
  }
  if (!sessions.list().includes(number) && sessions.list().length >= maxSessions()) return { ok: false, reason: 'full' };

  last.set(who, Date.now());
  const previous = flows.get(number);
  if (previous) { finish(previous); }
  const flow = { id: number, done: false, connected: false, on };
  flows.set(number, flow);

  await wa.disconnect(number);
  sessions.remove(number);
  on('loading', { number });
  flow.timer = setTimeout(() => expire(flow, 'failed'), CODE_WAIT_MS);

  wa.connect(number, {
    number,
    onCode: (code, requestedAt = Date.now()) => {
      if (flow.done) return;
      clearTimeout(flow.timer);
      // show the TRUE time left on WhatsApp's own clock (it started at requestedAt, before this even reached us)
      const left = CODE_TTL_MS - (Date.now() - requestedAt);
      if (left < MIN_SHOW_MS) { flow.timer = setTimeout(() => onTimeout(flow), 1); return; }
      db.by[number] = who; save();
      on('code', { code: String(code).match(/.{1,4}/g).join('-'), ttl: left, number });
      flow.timer = setTimeout(() => onTimeout(flow), left);
    },
    onOpen: () => succeed(flow),
    onLoggedOut: () => { if (!flow.connected) expire(flow, 'failed'); },
    onError: (error) => { console.error('[wapair]', error.message); expire(flow, 'failed'); }
  }).catch((error) => { console.error('[wapair]', error.message); expire(flow, 'failed'); });
  return { ok: true, number };
};

const can = (ctx, number) => ctx.isOwner || num(ctx.sender) === number || requesterOf(number) === num(ctx.sender);
const unpair = async (number) => { await wa.logout(number); delete db.by[number]; save(); };
const listAll = () => sessions.list().map((id) => ({ id, online: wa.isConnected(id), by: db.by[id] || '' }));

module.exports = { start, mode, setMode, can, unpair, listAll, requesterOf, num };
