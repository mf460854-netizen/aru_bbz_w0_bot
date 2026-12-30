const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "ban",
  category: "moderation",
  description: "ban a member from the group",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  const g = store.group(ctx.sessionId, ctx.jid);
  g.banned = g.banned || {};
  g.banned[num(who)] = true;
  store.save(ctx.sessionId);
  try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [who], 'remove'); } catch (_) {}
  return ctx.send({ text: '🚫 @' + num(who) + ' ' + sc('banned'), mentions: [who] });

  }
};
