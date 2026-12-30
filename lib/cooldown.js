// Per-command cooldown (anti-spam): ".cooldown play 20" = .play can only be used once every 20s per person in that group.
// A silent command spammer sees ONE short notice per cooldown window, then nothing (no reaction wall).
const store = require('./store');
const theme = require('./theme');

const map = (sid, jid) => { const g = store.group(sid, jid); g.cooldowns = g.cooldowns || {}; return g.cooldowns; };
const set = (sid, jid, cmd, seconds) => { const m = map(sid, jid); if (seconds > 0) m[cmd] = seconds; else delete m[cmd]; store.save(sid); };
const get = (sid, jid, cmd) => map(sid, jid)[cmd] || 0;

const last = new Map(); // `${sid}|${jid}|${cmd}|${who}` -> ts
const notified = new Map();

// -> true = allowed to run · false = blocked (a short notice was already sent, once per window)
const check = async (ctx, cmdName) => {
  const seconds = get(ctx.sessionId, ctx.jid, cmdName);
  if (!seconds || ctx.isOwner) return true;
  const key = `${ctx.sessionId}|${ctx.jid}|${cmdName}|${ctx.sender}`;
  const now = Date.now();
  const left = (last.get(key) || 0) + seconds * 1000 - now;
  if (left <= 0) { last.set(key, now); return true; }
  if (now - (notified.get(key) || 0) > 3000) {
    notified.set(key, now);
    ctx.send({ text: theme.box('⏳ sʟᴏᴡ ᴅᴏᴡɴ', [`${ctx.prefix}${cmdName} ᴀʙᴀʀ ${Math.ceil(left / 1000)}s ᴘᴏʀᴇ! 🥵`]) }).catch(() => {});
  }
  return false;
};

module.exports = { set, get, map, check };
