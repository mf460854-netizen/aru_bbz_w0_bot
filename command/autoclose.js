const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "autoclose",
  category: "lock",
  description: "auto close",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupSettingUpdate(ctx.jid, "announcement"); return ctx.reply('🔒 ' + sc("auto close") + ' ' + sc('updated') + ' ✅'); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
