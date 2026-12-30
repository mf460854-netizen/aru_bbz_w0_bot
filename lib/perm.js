// Permission helper — mirrors the anti-system pattern so every command can
// enforce group / admin / owner / bot-admin with one line.
// Usage:
//   const perm = require('../lib/perm');
//   run: async (ctx) => {
//     if (!perm.group(ctx)) return;          // ❌ "groups only"
//     if (!(await perm.admin(ctx))) return;  // ❌ "admin only" + bot-admin
//     ...                                   // ✅ proceed
//   }

const config = require('../config');
const groups = require('./group');
const { sc, num } = require('./util');
const theme = require('./theme');

const tag = (sender) => `@${num(sender)}`;

// cached group metadata for this message's jid
const metaOf = async (ctx, fresh = false) => {
  // cached (60s) + dropped automatically on promote/demote/add/remove events -> admin checks cost 0 ms
  try { return await groups.meta(ctx.sock, ctx.jid, { fresh }); } catch (_) { return null; }
};

// is the sender a group admin / superadmin?
const senderAdmin = async (ctx) => {
  const md = await metaOf(ctx);
  if (!md) return false;
  const ids = groups.identities(md.participants, ctx.sender, ctx.msg.key.participantAlt);
  if ([...ids].some((x) => config.isOwnerNumber(x))) return true;
  return groups.isAdminP(groups.find(md.participants, ctx.sender, ctx.msg.key.participantAlt));
};

const botIsAdmin = async (ctx) => {
  const md = await metaOf(ctx);
  return md ? groups.botAdmin(ctx.sock, md.participants) : false;
};

/* ---------- guards: each sends the denial itself and returns true/false ---------- */

// true if ctx is a group; otherwise sends "groups only" and returns false
const group = (ctx) => {
  if (ctx.isGroup) return true;
  ctx.send({ text: theme.groupFirstCard(ctx.sender), mentions: [ctx.sender] });
  return false;
};

const BOT_ADMIN_NEEDED = /^(kick|remove|add|promote|demote|mute|unmute|muteall|unmuteall|close|open|lock\w*|unlock|revoke|resetlink|delall|deleteall|wipeuser|clearuser|del|delete|ban|unban|kickall|removeall|setgpp|setgcpp|setgcname|setgcdesc|gcname|gcdesc|approve|reject|acceptall|rejectall|link|gclink|invite|invitelink|antidemote|antipromote|disappear|ephemeral|deltag|autoclose|autoopen)$/;

// true if the sender may use an admin command (owner OR group admin);
// also requires the bot itself to be a group admin. otherwise sends the denial.
const admin = async (ctx) => {
  const me = [ctx.sender];
  let md = await metaOf(ctx);
  if (!md) return ctx.send({ text: `⚠️ ${sc('could not read group info, try again!')}` }) && false;
  let ids = groups.identities(md.participants, ctx.sender, ctx.msg.key.participantAlt);
  let isAdmin = groups.isAdminP(groups.find(md.participants, ctx.sender, ctx.msg.key.participantAlt));
  let allowed = ctx.isOwner || isAdmin || [...ids].some((x) => config.isOwnerNumber(x));
  const typed = String(ctx.command || ctx.matched || '').toLowerCase();
  const needsBotAdmin = BOT_ADMIN_NEEDED.test(typed);
  if ((!allowed || (needsBotAdmin && !groups.botAdmin(ctx.sock, md.participants))) && !ctx.__permRetried) {
    ctx.__permRetried = true;
    const fresh = await metaOf(ctx, true);
    if (fresh) {
      md = fresh;
      ids = groups.identities(md.participants, ctx.sender, ctx.msg.key.participantAlt);
      isAdmin = groups.isAdminP(groups.find(md.participants, ctx.sender, ctx.msg.key.participantAlt));
      allowed = ctx.isOwner || isAdmin || [...ids].some((x) => config.isOwnerNumber(x));
    }
  }
  if (!allowed) {
    ctx.send({ text: theme.denyCard('admin', ctx.sender), mentions: me });
    return false;
  }
  // only the commands that really change the group need the BOT to be admin (tagall / welcome / goodbye / settings do not)
  if (needsBotAdmin && !groups.botAdmin(ctx.sock, md.participants)) {
    ctx.send({ text: theme.denyCard('botAdmin', ctx.sender), mentions: me });
    return false;
  }
  return true;
};

// owner-only (fromMe or owner number) — for restart / shutdown / mode etc.
const owner = (ctx) => {
  if (ctx.isOwner) return true;
  ctx.send({ text: theme.denyCard('owner', ctx.sender), mentions: [ctx.sender] });
  return false;
};

// master owner = the number in OWNER_NUMBER (the real owner of this whole bot), on ANY connected bot.
// Used for everything that changes the look of ALL bots (customize, bot name, menu image, language ...).
const isMaster = (ctx) => {
  const master = config.owner.number;
  if (!master) return false;
  const ids = [ctx.sender, ctx.msg && ctx.msg.key && ctx.msg.key.participantAlt, ctx.msg && ctx.msg.key && ctx.msg.key.remoteJidAlt, ctx.jid && !ctx.isGroup ? ctx.jid : null].filter(Boolean).map(num);
  if (ids.includes(master)) return true;
  // the bot's own number == master (master paired his own number)
  return Boolean(ctx.msg && ctx.msg.key && ctx.msg.key.fromMe && ctx.sock && ctx.sock.user && num(ctx.sock.user.id) === master);
};
const master = (ctx) => {
  if (isMaster(ctx)) return true;
  ctx.send({ text: theme.denyCard('owner', ctx.sender), mentions: [ctx.sender] });
  return false;
};

/* ---------- target extraction (mentioned / replied user) ---------- */

const ctxInfo = (ctx) => ctx.msg?.message?.extendedTextMessage?.contextInfo || {};
const mentions = (ctx) => ctxInfo(ctx).mentionedJid || [];
const quotedSender = (ctx) => ctxInfo(ctx).participant || null;
// first mentioned jid, else the sender of the replied message
const target = (ctx) => mentions(ctx)[0] || quotedSender(ctx);

// requireTarget: sends "tag or reply someone" when there is no target; returns the jid or null
const requireTarget = (ctx) => {
  const who = target(ctx);
  if (who) return who;
  ctx.send({ text: `⚠️ ${sc('tag or reply to the person you want to target!')} ❌`, mentions: [ctx.sender] });
  return null;
};

module.exports = { group, admin, owner, master, isMaster, metaOf, senderAdmin, botIsAdmin, tag, num, sc,
  mentions, quotedSender, target, requireTarget };
