// auto-added economy: .work — work for coins (every 1 hour)
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'work',
  alias: ['job'],
  category: 'economy',
  description: 'work for coins (every 1 hour)',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), u = eco.user(me), wait = 3600000 - (Date.now() - u.lastWork);
  if (wait > 0) return card(ctx, '⏳ ' + sc('tired'), [sc('rest for') + ' ' + eco.left(wait)]);
  const jobs = ['coded a bot', 'delivered food', 'fixed a server', 'drove a rickshaw', 'edited a video', 'sold tea', 'taught a class', 'designed a logo'];
  const gain = eco.rnd(120, 450); u.lastWork = Date.now(); eco.add(me, gain);
  return card(ctx, '💼 ' + sc('work done'), ['@' + me, sc('you') + ' ' + jobs[eco.rnd(0, jobs.length - 1)], '+' + eco.fmt(gain) + ' ' + C]);
    } catch (e) {
      console.error('[work]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
