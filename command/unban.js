const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "unban",
  category: "moderation",
  description: "unban a member",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  const g = store.group(ctx.sessionId, ctx.jid);
  g.banned = g.banned || {};
  delete g.banned[num(who)];
  store.save(ctx.sessionId);
  return ctx.send({ text: '✅ @' + num(who) + ' ' + sc('unbanned'), mentions: [who] });

  }
};
