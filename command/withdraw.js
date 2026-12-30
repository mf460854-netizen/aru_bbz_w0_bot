// auto-added economy: .withdraw — take coins out of the bank
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'withdraw',
  alias: ['with'],
  category: 'economy',
  description: 'take coins out of the bank',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), n = eco.amountOf(ctx.args[0], u.bank);
  if (!n) return usage(ctx, '<amount|all>');
  if (n > u.bank) return card(ctx, '❌ ' + sc('not enough in bank'), ['🏦 ' + eco.fmt(u.bank)]);
  u.bank -= n; u.coins += n; eco.save();
  return card(ctx, '👛 ' + sc('withdrawn'), [eco.fmt(n) + ' ' + C, C + ' ' + sc('wallet') + ' : ' + eco.fmt(u.coins)]);
    } catch (e) {
      console.error('[withdraw]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
