const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "open",
  category: "lock",
  description: "group open (all can send)",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupSettingUpdate(ctx.jid, "not_announcement"); return ctx.reply('🔒 ' + sc("group open (all can send)") + ' ' + sc('updated') + ' ✅'); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
