const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "demote",
  category: "admin",
  description: "demote an admin",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [who], 'demote'); return ctx.send({ text: '✅ @' + num(who) + ' ' + sc('demoted'), mentions: [who] }); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
