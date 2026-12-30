const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "addtag",
  category: "tag",
  description: "add a tagged member",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  const g = store.group(ctx.sessionId, ctx.jid);
  g.tags = g.tags || {};
  g.tags[num(who)] = (ctx.raw || '').replace(/@\d+/g, '').trim() || 'tagged';
  store.save(ctx.sessionId);
  return ctx.send({ text: '✅ @' + num(who) + ' ' + sc('tagged'), mentions: [who] });

  }
};
