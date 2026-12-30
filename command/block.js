const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "block",
  category: "moderation",
  description: "block a user (owner)",
  run: async (ctx) => {

  if (!perm.owner(ctx)) return;
  const who = perm.requireTarget(ctx); if (!who) return;
  try { await ctx.sock.updateBlockStatus(who, 'block'); return ctx.reply('🚫 ' + sc('blocked') + ' @' + num(who)); }
  catch (_) { return ctx.reply('⚠️ ' + sc('failed')); }

  }
};
