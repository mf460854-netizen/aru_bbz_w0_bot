// auto-added economy: .coindaily — daily coins with streak bonus
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'coindaily',
  alias: ['dailycoins','cdaily'],
  category: 'economy',
  description: 'daily coins with streak bonus',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), since = Date.now() - u.lastDaily;
  if (since < 20 * 3600000) return card(ctx, '⏳ ' + sc('already claimed'), [sc('come back in') + ' ' + eco.left(20 * 3600000 - since)]);
  u.streak = since < 48 * 3600000 ? (u.streak || 0) + 1 : 1; u.lastDaily = Date.now();
  const gain = 500 + Math.min(u.streak, 30) * 50 + eco.rnd(0, 200); eco.add(me, gain);
  return card(ctx, '🎁 ' + sc('daily coins'), ['@' + me, '+' + eco.fmt(gain) + ' ' + C, '🔥 ' + sc('streak') + ' : ' + u.streak + ' ' + sc('days')]);
    } catch (e) {
      console.error('[coindaily]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
