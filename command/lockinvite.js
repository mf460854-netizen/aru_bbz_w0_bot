const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "lockinvite",
  category: "lock",
  description: "group invite lock",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupSettingUpdate(ctx.jid, "locked"); return ctx.reply('🔒 ' + sc("group invite lock") + ' ' + sc('updated') + ' ✅'); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
