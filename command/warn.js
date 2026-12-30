const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "warn",
  category: "moderation",
  description: "warn a member",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  const g = store.group(ctx.sessionId, ctx.jid);
  g.warns = g.warns || {}; g.warns.mod = g.warns.mod || {};
  const n = num(who);
  g.warns.mod[n] = (g.warns.mod[n] || 0) + 1;
  const c = g.warns.mod[n];
  store.save(ctx.sessionId);
  if (c >= 3) {
    try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [who], 'remove'); } catch (_) {}
    delete g.warns.mod[n]; store.save(ctx.sessionId);
    return ctx.send({ text: '🚫 @' + num(who) + ' ' + sc('kicked (3 warnings)'), mentions: [who] });
  }
  return ctx.send({ text: '⚠️ @' + num(who) + ' ' + sc('warned') + ' (' + c + '/3)', mentions: [who] });

  }
};
