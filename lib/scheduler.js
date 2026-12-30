// .schedule — daily recurring auto-messages in a group ("09:00 Good morning!"). Survives restarts.
const store = require('./store');
const theme = require('./theme');

const timers = new Map(); // id -> timeout
const list = (sid, jid) => { const g = store.group(sid, jid); g.schedules = g.schedules || []; return g.schedules; };

const HHMM = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const nextRun = (hh, mm) => {
  const n = new Date();
  const t = new Date(n.getFullYear(), n.getMonth(), n.getDate(), hh, mm, 0, 0);
  if (t <= n) t.setDate(t.getDate() + 1);
  return t.getTime();
};

const fire = (sock, sid, jid, job) => {
  if (timers.has(job.id)) clearTimeout(timers.get(job.id));
  const wait = Math.max(1000, job.at - Date.now());
  timers.set(job.id, setTimeout(async () => {
    try { await sock.sendMessage(jid, { text: theme.box('📅 ᴅᴀɪʟʏ ᴍᴇssᴀɢᴇ', job.text.split('\n')) }); } catch (_) {}
    job.at = nextRun(job.hh, job.mm);
    store.save(sid);
    fire(sock, sid, jid, job);
  }, wait));
};

const add = (sock, sid, jid, hh, mm, text) => {
  const arr = list(sid, jid);
  const job = { id: `${Date.now()}${Math.floor(Math.random() * 1000)}`, hh, mm, text: String(text).slice(0, 500), at: nextRun(hh, mm) };
  arr.push(job); store.save(sid);
  fire(sock, sid, jid, job);
  return job;
};

const remove = (sid, jid, index) => {
  const arr = list(sid, jid);
  if (index < 0 || index >= arr.length) return null;
  const [gone] = arr.splice(index, 1);
  if (timers.has(gone.id)) { clearTimeout(timers.get(gone.id)); timers.delete(gone.id); }
  store.save(sid);
  return gone;
};

// resume every group's schedules for a session once it (re)connects
const resume = (sock, sid) => {
  const db = store.load(sid);
  for (const jid of Object.keys(db.groups || {})) {
    for (const job of list(sid, jid)) {
      if (!job.at || job.at < Date.now()) job.at = nextRun(job.hh, job.mm);
      if (!timers.has(job.id)) fire(sock, sid, jid, job);
    }
  }
};

module.exports = { add, remove, list, resume, HHMM, nextRun };
