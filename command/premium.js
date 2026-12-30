// auto-added: .premium — check your / this group premium status
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'premium',
  alias: ['mypremium','vip'],
  category: 'member',
  description: 'check your / this group premium status',
  run: async (ctx) => {
    try {
  const prem = require('../lib/premium'); const db = prem.db();
  const u = db.users[num(ctx.sender)] || 0, g = ctx.isGroup ? (db.groups[ctx.jid] || 0) : 0;
  return ctx.send({ text: theme.box('💎 ' + sc('premium status'), ['👤 ' + sc('you') + ' : ' + (u > Date.now() ? '✅ ' + prem.leftText(u) : '❌ ' + sc('free')), ...(ctx.isGroup ? ['👥 ' + sc('group') + ' : ' + (g > Date.now() ? '✅ ' + prem.leftText(g) : '❌ ' + sc('free'))] : []), '', '🔑 ' + ctx.prefix + 'redeem <code>']) });
    } catch (e) {
      console.error('[premium]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
