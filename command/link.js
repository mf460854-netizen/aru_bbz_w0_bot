const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "link",
  category: "admin",
  description: "group invite link",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { const code = await ctx.sock.groupInviteCode(ctx.jid); return ctx.reply('🔗 https://chat.whatsapp.com/' + code); }
  catch (_) { return ctx.reply('⚠️ ' + sc('could not get link')); }

  }
};
