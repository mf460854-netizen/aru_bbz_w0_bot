// auto-added economy: .dicebet — dice duel vs the bot  .dicebet <amount>
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'dicebet',
  alias: ['dice2'],
  category: 'economy',
  description: 'dice duel vs the bot  .dicebet <amount>',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), bet = eco.amountOf(ctx.args[0], u.coins);
  if (!bet || bet < 10) return usage(ctx, '<amount>');
  if (bet > u.coins) return card(ctx, '❌ ' + sc('not enough coins'), [C + ' ' + eco.fmt(u.coins)]);
  const a = eco.rnd(1, 6), b = eco.rnd(1, 6); const net = a > b ? bet : a < b ? -bet : 0; eco.add(me, net);
  return card(ctx, '🎲 ' + sc('dice duel'), [sc('you') + ' : ' + a, sc('bot') + ' : ' + b, net > 0 ? '🎉 +' + eco.fmt(net) : net < 0 ? '💸 ' + eco.fmt(net) : '🤝 ' + sc('draw')]);
    } catch (e) {
      console.error('[dicebet]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
