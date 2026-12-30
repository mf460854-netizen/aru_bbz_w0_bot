// auto-added economy: .slots — slot machine  .slots <bet>
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'slots',
  alias: ['slot'],
  category: 'economy',
  description: 'slot machine  .slots <bet>',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), bet = eco.amountOf(ctx.args[0], u.coins);
  if (!bet || bet < 10) return usage(ctx, '<bet min 10 | all | half>');
  if (bet > u.coins) return card(ctx, '❌ ' + sc('not enough coins'), [C + ' ' + eco.fmt(u.coins)]);
  const S = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];
  const r = [0, 0, 0].map(() => S[eco.rnd(0, S.length - 1)]);
  let mult = 0; if (r[0] === r[1] && r[1] === r[2]) mult = r[0] === '7️⃣' ? 10 : r[0] === '💎' ? 6 : 4; else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) mult = 1.5;
  const net = Math.round(bet * mult) - bet; eco.add(me, net);
  return card(ctx, '🎰 ' + sc('slots'), ['[ ' + r.join(' | ') + ' ]', '', net >= 0 ? '🎉 ' + sc('won') + ' +' + eco.fmt(net) + ' ' + C : '💸 ' + sc('lost') + ' ' + eco.fmt(bet) + ' ' + C, C + ' ' + sc('now') + ' : ' + eco.fmt(eco.user(me).coins)]);
    } catch (e) {
      console.error('[slots]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
