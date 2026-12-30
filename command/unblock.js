const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "unblock",
  category: "moderation",
  description: "unblock a user (owner)",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  try { await ctx.sock.updateBlockStatus(who, 'unblock'); return ctx.reply('✅ ' + sc('unblocked') + ' @' + num(who)); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
