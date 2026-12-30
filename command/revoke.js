const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "revoke",
  category: "admin",
  description: "revoke invite link",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx))) return;
  try { await ctx.sock.groupRevokeInvite(ctx.jid); return ctx.reply('✅ ' + sc('invite link revoked')); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
