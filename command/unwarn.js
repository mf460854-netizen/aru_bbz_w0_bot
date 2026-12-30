const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "unwarn",
  category: "moderation",
  description: "reset warnings for a member",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  const g = store.group(ctx.sessionId, ctx.jid);
  g.warns = g.warns || {}; g.warns.mod = g.warns.mod || {};
  delete g.warns.mod[num(who)];
  store.save(ctx.sessionId);
  return ctx.send({ text: '✅ @' + num(who) + ' ' + sc('warnings reset'), mentions: [who] });

  }
};
