// Public "pair portal": anybody can enter a number, request a code and link — each visitor sees ONLY their own code.
// Used by the hosted page  <PANEL_URL>/pair  and by the in-chat web view that .pairc posts.
const crypto = require('crypto');
const wapair = require('./wapair');
const sessions = require('./sessions');

const jobs = new Map();            // token -> { number, state, code, ttl, at, ip }
const hits = new Map();            // ip -> [timestamps]
const TOKEN_TTL = 10 * 60 * 1000;

const sweep = () => { const now = Date.now(); for (const [k, j] of jobs) if (now - j.at > TOKEN_TTL) jobs.delete(k); for (const [ip, a] of hits) { const f = a.filter((x) => now - x < 3600000); if (f.length) hits.set(ip, f); else hits.delete(ip); } };
setInterval(sweep, 60000).unref();

const request = async (ip, rawNumber) => {
  const arr = (hits.get(ip) || []).filter((x) => Date.now() - x < 3600000);
  if (arr.length >= 8) return { error: 'too many requests — try again later' };
  if (arr.length && Date.now() - arr[arr.length - 1] < 15000) return { error: 'please wait a few seconds' };
  arr.push(Date.now()); hits.set(ip, arr);

  const token = crypto.randomBytes(16).toString('hex');
  const job = { number: '', state: 'loading', code: '', ttl: 0, at: Date.now(), ip };
  jobs.set(token, job);
  const res = await wapair.start({
    raw: String(rawNumber || ''), requester: 'web:' + ip, isOwner: false,
    on: (event, d = {}) => {
      if (event === 'code') { job.state = 'code'; job.code = d.code; job.ttl = d.ttl; job.codeAt = Date.now(); }
      else if (event === 'connected') { job.state = 'connected'; job.code = ''; }
      else if (event === 'expired' || event === 'failed') { job.state = event; job.code = ''; }
    }
  });
  if (!res.ok) {
    jobs.delete(token);
    const msg = { off: 'pairing is switched off', owner: 'pairing is closed right now', invalid: 'that number does not look right (use the country code)', connected: 'this number is already connected', cooldown: 'please wait ' + (res.wait || 30) + 's', full: 'the bot is full right now' }[res.reason] || 'could not start pairing';
    return { error: msg };
  }
  job.number = res.number;
  return { token };
};

// ONLY the holder of the token can read the code
const status = (token) => {
  const j = jobs.get(String(token || ''));
  if (!j) return { state: 'gone' };
  const left = j.state === 'code' ? Math.max(0, j.ttl - (Date.now() - j.codeAt)) : 0;
  return { state: j.state, code: j.state === 'code' ? j.code : '', left, number: j.number };
};

const stats = () => {
  let online = 0, total = 0;
  try { const l = sessions.list(); total = l.length; online = l.filter((id) => require('./whatsapp').isConnected(id)).length; } catch (_) {}
  let commands = 0; try { commands = require('./loader').all().length; } catch (_) {}
  return { online, total, commands, uptime: Math.floor(process.uptime()), mode: wapair.mode(), at: Date.now() };
};
module.exports = { request, status, stats };
