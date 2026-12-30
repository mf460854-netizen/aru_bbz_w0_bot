const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "promote",
  category: "admin",
  description: "promote to admin",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [who], 'promote'); return ctx.send({ text: '✅ @' + num(who) + ' ' + sc('promoted'), mentions: [who] }); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
