// Automation Studio: event-based "if a message contains X, do Y" rules per group/chat,
// one-time announcements, a scheduled report to the monitor bot, and a history of what fired.
const store = require('./store');

/* ---------- history (ring buffer, newest last) ---------- */
const HIST_MAX = 200;
let history = [];
const log = (kind, sessionId, jid, detail) => {
  history.push({ at: Date.now(), kind, sessionId, jid, detail: String(detail).slice(0, 200) });
  if (history.length > HIST_MAX) history.shift();
};
const recent = (n = 20) => history.slice(-n);

/* ---------- event-based rules: trigger (contains/exact) -> action (reply/react) ---------- */
const rules = (sid, jid) => { const g = store.group(sid, jid); g.automation = g.automation || []; return g.automation; };

const addRule = (sid, jid, triggerText, mode, actionType, payload) => {
  const arr = rules(sid, jid);
  if (arr.length >= 25) throw new Error('max 25 automation rules per group');
  const rule = { id: `${Date.now()}${Math.floor(Math.random() * 1000)}`, trigger: String(triggerText).slice(0, 200), mode, action: actionType, payload: String(payload || '').slice(0, 800), hits: 0 };
  arr.push(rule); store.save(sid);
  return rule;
};
const removeRule = (sid, jid, index) => {
  const arr = rules(sid, jid);
  if (index < 0 || index >= arr.length) return null;
  const [gone] = arr.splice(index, 1); store.save(sid);
  return gone;
};
const listRules = (sid, jid) => rules(sid, jid);

// find the first matching rule for incoming text, or null
const match = (sid, jid, text) => {
  const low = String(text || '').toLowerCase();
  for (const r of rules(sid, jid)) {
    const t = r.trigger.toLowerCase();
    const hit = r.mode === 'exact' ? low === t : r.mode === 'starts' ? low.startsWith(t) : low.includes(t);
    if (hit) return r;
  }
  return null;
};

// called by the handler on every plain group message; returns true if it handled (sent) something
const applyRule = async (sock, sid, jid, msg, text) => {
  const r = match(sid, jid, text);
  if (!r) return false;
  r.hits = (r.hits || 0) + 1; store.save(sid);
  try {
    if (r.action === 'react') await sock.sendMessage(jid, { react: { text: r.payload.slice(0, 8) || '👍', key: msg.key } });
    else await sock.sendMessage(jid, { text: r.payload }, { quoted: msg });
    log('rule', sid, jid, `"${r.trigger}" -> ${r.action}`);
    return true;
  } catch (e) { log('rule-error', sid, jid, e.message); return false; }
};

/* ---------- one-time announcements (vs .schedule's daily recurring) ---------- */
const timers = new Map();
const announcements = (sid, jid) => { const g = store.group(sid, jid); g.announcements = g.announcements || []; return g.announcements; };

const fireAnnouncement = (sock, sid, jid, job) => {
  const wait = Math.max(1000, job.at - Date.now());
  timers.set(job.id, setTimeout(async () => {
    try { await sock.sendMessage(jid, { text: require('./theme').box('📢 ANNOUNCEMENT', job.text.split('\n')) }); log('announcement', sid, jid, job.text); } catch (_) {}
    const arr = announcements(sid, jid);
    const i = arr.findIndex((j) => j.id === job.id);
    if (i >= 0) arr.splice(i, 1);
    store.save(sid);
    timers.delete(job.id);
  }, wait));
};

const addAnnouncement = (sock, sid, jid, atMs, text) => {
  const arr = announcements(sid, jid);
  if (atMs <= Date.now()) throw new Error('that time is already in the past');
  const job = { id: `ann_${Date.now()}${Math.floor(Math.random() * 1000)}`, at: atMs, text: String(text).slice(0, 500) };
  arr.push(job); store.save(sid);
  fireAnnouncement(sock, sid, jid, job);
  return job;
};

// resume announcements + scheduled reports for a session after (re)connect
const resume = (sock, sid) => {
  const db = store.load(sid);
  for (const jid of Object.keys(db.groups || {})) {
    for (const job of announcements(sid, jid)) {
      if (job.at < Date.now()) continue; // missed while offline — drop silently rather than spam late
      if (!timers.has(job.id)) fireAnnouncement(sock, sid, jid, job);
    }
  }
};

/* ---------- scheduled reports: send the monitor bot's server report on a recurring HH:MM ---------- */
const settings = require('./settings');
const reportTimer = { id: null };
const nextRun = (hh, mm) => { const n = new Date(); const t = new Date(n.getFullYear(), n.getMonth(), n.getDate(), hh, mm, 0, 0); if (t <= n) t.setDate(t.getDate() + 1); return t.getTime(); };
const fireReport = () => {
  const cfg = settings.get('scheduledReport', null);
  if (!cfg) return;
  const wait = Math.max(1000, nextRun(cfg.hh, cfg.mm) - Date.now());
  if (reportTimer.id) clearTimeout(reportTimer.id);
  reportTimer.id = setTimeout(async () => {
    try { await require('./monitor').notify('SCHEDULED_REPORT', await require('./monitor').serverReport(), 'scheduled', 0); log('report', '-', '-', 'sent to monitor bot'); } catch (_) {}
    fireReport();
  }, wait);
};
const setScheduledReport = (hh, mm) => { settings.set('scheduledReport', { hh, mm }); fireReport(); };
const clearScheduledReport = () => { settings.set('scheduledReport', null); if (reportTimer.id) clearTimeout(reportTimer.id); reportTimer.id = null; };
const scheduledReport = () => settings.get('scheduledReport', null);
const resumeReport = () => { if (settings.get('scheduledReport', null)) fireReport(); };

module.exports = {
  log, recent,
  addRule, removeRule, listRules, applyRule,
  addAnnouncement, announcements, resume,
  setScheduledReport, clearScheduledReport, scheduledReport, resumeReport
};
