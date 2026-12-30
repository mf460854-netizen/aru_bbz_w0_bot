// Short-term log of who sent which message in each group (used by .delall).
// Memory only: kept for 24h, max 500 messages per member and 800 members per group.
const { num } = require('./util');

const TTL = 24 * 60 * 60 * 1000;
const PER_USER = 500;
const PER_GROUP = 800;
const logs = new Map(); // `${session}|${group}` -> Map(memberNumber -> [{ id, participant, at }])

const bucket = (sid, jid) => {
  const k = `${sid}|${jid}`;
  let b = logs.get(k);
  if (!b) logs.set(k, (b = new Map()));
  return b;
};

const record = (sid, msg) => {
  const key = msg && msg.key;
  if (!key || !key.remoteJid || !key.remoteJid.endsWith('@g.us') || !key.id) return;
  const who = key.fromMe ? (key.participant || 'me') : key.participant;
  if (!who) return;
  const entry = { id: key.id, participant: key.participant, fromMe: Boolean(key.fromMe), at: Date.now() };
  const b = bucket(sid, key.remoteJid);
  // a member can be known by a phone number AND a lid — file the message under both
  for (const n of new Set([who, key.participantAlt].filter(Boolean).map(num))) {
    let arr = b.get(n);
    if (!arr) b.set(n, (arr = []));
    arr.push(entry);
    if (arr.length > PER_USER) arr.splice(0, arr.length - PER_USER);
  }
  if (b.size > PER_GROUP) { // forget the quietest members first
    const oldest = [...b.entries()].sort((x, y) => (x[1][x[1].length - 1]?.at || 0) - (y[1][y[1].length - 1]?.at || 0))[0];
    if (oldest) b.delete(oldest[0]);
  }
};

// every logged message of any of these member ids (numbers) -> [{ id, participant }]  (unique, newest first)
const collect = (sid, jid, ids) => {
  const b = logs.get(`${sid}|${jid}`);
  if (!b) return [];
  const cutoff = Date.now() - TTL;
  const seen = new Map();
  for (const n of ids) {
    for (const e of b.get(String(n)) || []) if (e.at >= cutoff) seen.set(e.id, e);
  }
  return [...seen.values()].sort((a, b2) => b2.at - a.at);
};

const forget = (sid, jid, ids) => {
  const b = logs.get(`${sid}|${jid}`);
  if (b) for (const n of ids) b.delete(String(n));
};

// housekeeping
setInterval(() => {
  const cutoff = Date.now() - TTL;
  for (const [k, b] of logs) {
    for (const [n, arr] of b) {
      const keep = arr.filter((e) => e.at >= cutoff);
      if (keep.length) b.set(n, keep); else b.delete(n);
    }
    if (!b.size) logs.delete(k);
  }
}, 30 * 60 * 1000).unref();

module.exports = { record, collect, forget };
