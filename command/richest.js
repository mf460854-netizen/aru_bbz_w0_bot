// auto-added economy: .richest — richest people leaderboard
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'richest',
  alias: ['cointop','coinlb'],
  category: 'economy',
  description: 'richest people leaderboard',
  run: async (ctx) => {
    try {
  const list = eco.top(10); if (!list.length) return ctx.reply('ℹ️ ' + sc('nobody has coins yet'));
  const medals = ['🥇', '🥈', '🥉'];
  return ctx.send({ text: theme.box('🏆 ' + sc('richest'), list.map((x, i) => (medals[i] || (i + 1) + '.') + ' @' + x.id + ' — ' + eco.fmt(x.total) + ' ' + C)), mentions: list.map((x) => x.id + '@s.whatsapp.net') });
    } catch (e) {
      console.error('[richest]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
