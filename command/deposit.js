// auto-added economy: .deposit — move coins to the bank (safe from rob)
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'deposit',
  alias: ['dep'],
  category: 'economy',
  description: 'move coins to the bank (safe from rob)',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), n = eco.amountOf(ctx.args[0], u.coins);
  if (!n) return usage(ctx, '<amount|all>');
  if (n > u.coins) return card(ctx, '❌ ' + sc('not enough coins'), [C + ' ' + eco.fmt(u.coins)]);
  u.coins -= n; u.bank += n; eco.save();
  return card(ctx, '🏦 ' + sc('deposited'), [eco.fmt(n) + ' ' + C, '🏦 ' + sc('bank') + ' : ' + eco.fmt(u.bank)]);
    } catch (e) {
      console.error('[deposit]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
