// auto-added economy: .bet — coin flip bet  .bet <amount> <heads|tails>
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'bet',
  alias: ['headtail'],
  category: 'economy',
  description: 'coin flip bet  .bet <amount> <heads|tails>',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), bet = eco.amountOf(ctx.args[0], u.coins), pick = (ctx.args[1] || '').toLowerCase()[0];
  if (!bet || bet < 10 || !['h', 't'].includes(pick)) return usage(ctx, '<amount> <heads|tails>');
  if (bet > u.coins) return card(ctx, '❌ ' + sc('not enough coins'), [C + ' ' + eco.fmt(u.coins)]);
  const res = Math.random() < 0.5 ? 'h' : 't', win = res === pick; eco.add(me, win ? bet : -bet);
  return card(ctx, '🪙 ' + sc('coin flip'), [sc('result') + ' : ' + (res === 'h' ? sc('heads') : sc('tails')), win ? '🎉 +' + eco.fmt(bet) + ' ' + C : '💸 -' + eco.fmt(bet) + ' ' + C, C + ' ' + sc('now') + ' : ' + eco.fmt(eco.user(me).coins)]);
    } catch (e) {
      console.error('[bet]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
