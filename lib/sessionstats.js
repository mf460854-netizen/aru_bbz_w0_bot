// Per-session health numbers (online time, reconnects, close codes, message counts) for .health / .health2 / the panel.
const sessions = new Map();
const get = (id) => { const k = String(id); if (!sessions.has(k)) sessions.set(k, { openAt: 0, identity: '', closes: [], sent: [], recv: [], reconnects: 0, firstSeen: Date.now() }); return sessions.get(k); };
const trim = (arr, ms) => { const now = Date.now(); while (arr.length && now - arr[0] > ms) arr.shift(); return arr.length; };

const onOpen = (id, identity) => { const s = get(id); s.openAt = Date.now(); s.identity = identity || s.identity; };
const onClose = (id, code) => { const s = get(id); s.openAt = 0; s.reconnects++; s.closes.push({ code: code || 0, at: Date.now() }); if (s.closes.length > 30) s.closes.shift(); };
const onSend = (id) => { const s = get(id); s.sent.push(Date.now()); if (s.sent.length > 2000) s.sent.splice(0, 1000); };
const onRecv = (id) => { const s = get(id); s.recv.push(Date.now()); if (s.recv.length > 2000) s.recv.splice(0, 1000); };

const summary = (id) => {
  const s = get(id); const now = Date.now();
  const closes1h = s.closes.filter((c) => now - c.at < 3600000);
  const last = s.closes[s.closes.length - 1];
  const sent1m = trim(s.sent, 60000), recv1m = trim(s.recv, 60000);
  const sent1h = s.sent.filter((x) => now - x < 3600000).length;
  const flag = closes1h.length >= 6 ? 'bad' : closes1h.length >= 3 || sent1m > 40 ? 'warn' : 'good';
  return { id: String(id), online: Boolean(s.openAt), upMs: s.openAt ? now - s.openAt : 0, identity: s.identity || '—', reconnects: s.reconnects, closes1h: closes1h.length, lastClose: last || null, sent1m, recv1m, sent1h, flag };
};
module.exports = { onOpen, onClose, onSend, onRecv, summary };
