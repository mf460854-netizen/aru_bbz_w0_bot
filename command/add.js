const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "add",
  category: "admin",
  description: "add a number to the group",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  const ph = (ctx.args[0] || '').replace(/\D/g, '');
  if (!ph) return ctx.reply('💡 .add 8801XXXXXXXXX');
  const jid = ph + '@s.whatsapp.net';
  try { await ctx.sock.groupParticipantsUpdate(ctx.jid, [jid], 'add'); return ctx.reply('✅ @' + ph + ' ' + sc('added')); }
  catch (_) { return ctx.reply('⚠️ ' + sc('could not add')); }

  }
};
