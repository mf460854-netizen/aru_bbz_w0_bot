const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "resetwarn",
  category: "moderation",
  description: "reset warnings",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx);
  const g = store.group(ctx.sessionId, ctx.jid);
  g.warns = g.warns || {}; g.warns.mod = g.warns.mod || {};
  if (who) { delete g.warns.mod[num(who)]; store.save(ctx.sessionId); return ctx.send({ text: '✅ @' + num(who) + ' ' + sc('warnings reset'), mentions: [who] }); }
  g.warns.mod = {}; store.save(ctx.sessionId);
  return ctx.reply('✅ ' + sc('all warnings reset'));

  }
};
