// Security Center: audit log, per-IP web rate limiting, and the emergency maintenance switch.
const fs = require('fs');
const path = require('path');
const settings = require('./settings');
const FILE = path.join(__dirname, '..', 'data', 'security.log');
const MAX_LINES = 500;
let ring = [];
try { ring = fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).slice(-MAX_LINES); } catch (_) {}

const mask = (s) => String(s || '').replace(/\d{7,}/g, (d) => `***${d.slice(-3)}`);

const log = (category, detail) => {
  const line = `${new Date().toISOString()} [${category}] ${mask(detail)}`;
  ring.push(line);
  if (ring.length > MAX_LINES) ring.shift();
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.appendFileSync(FILE, line + '\n'); } catch (_) {}
  try { if (/FAIL|DENY|UNAUTHORIZED/.test(category)) require('./monitor').notify('SECURITY', `${category}: ${mask(detail)}`, `sec:${category}:${mask(detail)}`, 300000); } catch (_) {}
  return line;
};
const recent = (n = 20) => ring.slice(-n);

// simple per-key token bucket for web endpoints (login attempts, panel API, pairing requests)
const RATE = Math.max(1, Number(process.env.WEB_RATE || 20));   // requests
const WINDOW = Math.max(1000, Number(process.env.WEB_RATE_WINDOW || 60000)); // per ms
const buckets = new Map();
const allow = (key) => {
  const now = Date.now();
  const b = buckets.get(key) || { count: 0, resetAt: now + WINDOW };
  if (now > b.resetAt) { b.count = 0; b.resetAt = now + WINDOW; }
  b.count += 1;
  buckets.set(key, b);
  if (buckets.size > 5000) buckets.clear();
  return b.count <= RATE;
};

// emergency maintenance mode: only the owner gets replies while it's on
const maintenanceOn = () => settings.get('maintenance', false) === true;
const setMaintenance = (on) => { settings.set('maintenance', Boolean(on)); log(on ? 'MAINTENANCE_ON' : 'MAINTENANCE_OFF', 'toggled by owner'); return on; };

module.exports = { log, recent, allow, maintenanceOn, setMaintenance, mask };
