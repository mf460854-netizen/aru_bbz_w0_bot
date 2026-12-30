// auto-added economy: .wallet — your coins wallet & bank
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'wallet',
  alias: ['balance','bal','coins'],
  category: 'economy',
  description: 'your coins wallet & bank',
  run: async (ctx) => {
    try {
  const u = eco.user(num(ctx.sender));
  return card(ctx, '👛 ' + sc('wallet'), ['@' + num(ctx.sender), C + ' ' + sc('wallet') + ' : ' + eco.fmt(u.coins), '🏦 ' + sc('bank') + ' : ' + eco.fmt(u.bank), '💎 ' + sc('total') + ' : ' + eco.fmt(u.coins + u.bank)]);
    } catch (e) {
      console.error('[wallet]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
