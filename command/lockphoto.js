const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "lockphoto",
  category: "lock",
  description: "group photo lock",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupSettingUpdate(ctx.jid, "locked"); return ctx.reply('🔒 ' + sc("group photo lock") + ' ' + sc('updated') + ' ✅'); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
