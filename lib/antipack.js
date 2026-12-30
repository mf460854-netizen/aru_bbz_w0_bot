// Presets that switch many anti-features on / off at once.
//   .anti all <on|delete|warn|kick|off>   every anti-feature       (antilink stays ON + kick, always)
//   .antimedia <on|delete|warn|kick|off>  image/video/gif/voice/audio/document/sticker
//   .protect low|medium|high|max          ready-made tiers
const store = require('./store');
const { FEATURES } = require('./anti');

const MEDIA = ['antiimage', 'antivideo', 'antigif', 'antivoice', 'antiaudio', 'antidocument', 'antisticker'];
const ALL = Object.keys(FEATURES);
const TIERS = {
  low: ['antilink'],
  medium: ['antilink', 'antigroup', 'antibadword', 'antiscam', 'antispam', 'antitagall'],
  high: ['antilink', 'antigroup', 'antibadword', 'antiscam', 'antispam', 'antitagall', 'antiflood', 'antibot', 'antinsfw', 'antivirus', 'antichannel', 'antiforward', 'antistatusmention', 'antibypass'],
  max: ALL
};
const MODE = { on: 'delete', enable: 'delete', delete: 'delete', warn: 'warn', kick: 'kick', off: 'off', disable: 'off' };
const modeOf = (w) => MODE[String(w || '').toLowerCase()] || null;

const apply = (sessionId, jid, names, mode, { lockLink = true } = {}) => {
  const g = store.group(sessionId, jid);
  let n = 0;
  for (const name of names) {
    if (!FEATURES[name]) continue;
    const c = (g.anti[name] = g.anti[name] || { mode: 'off', msgs: {} });
    c.mode = mode; n++;
  }
  if (lockLink) { g.antilinkLock = true; const c = (g.anti.antilink = g.anti.antilink || { mode: 'off', msgs: {} }); c.mode = 'kick'; }
  store.save(sessionId);
  return n;
};
const unlock = (sessionId, jid) => { const g = store.group(sessionId, jid); g.antilinkLock = false; store.save(sessionId); };
const status = (sessionId, jid) => {
  const g = store.group(sessionId, jid);
  const on = [], off = [];
  for (const n of ALL) { const m = g.anti[n] && g.anti[n].mode; (m && m !== 'off' ? on : off).push({ name: n, mode: m }); }
  return { on, off, locked: Boolean(g.antilinkLock) };
};
module.exports = { MEDIA, ALL, TIERS, modeOf, apply, unlock, status };
