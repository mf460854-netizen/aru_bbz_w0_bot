// auto-added: .quizlb — this week quiz leaderboard
const contest = require('../lib/contest');
const theme = require('../lib/theme');
const eco = require('../lib/economy');
const { sc, num } = require('../lib/util');
const L = ['A', 'B', 'C', 'D'];

module.exports = {
  name: 'quizlb',
  alias: ['weekly','weeklyboard'],
  category: 'game',
  description: 'this week quiz leaderboard',
  run: async (ctx) => {
    try {
  if (!ctx.isGroup) return ctx.reply('ℹ️ ' + sc('use this in a group'));
  const b = contest.board(ctx.jid, 10); const m = ['🥇', '🥈', '🥉'];
  return ctx.send({ text: theme.box('🏆 ' + sc('weekly quiz') + ' ' + contest.weekKey(), [...(b.length ? b.map((x, i) => (m[i] || (i + 1) + '.') + ' @' + x.id + ' — ' + x.pts) : [sc('nobody has scored yet') + '  ➜  ' + ctx.prefix + 'quiz']), '', '🎁 ' + contest.PRIZES.map((p, i) => m[i] + ' ' + p + '🪙').join('  '), '⏳ ' + sc('resets in') + ' ' + contest.daysLeft() + ' ' + sc('days')]), mentions: b.map((x) => x.id + '@s.whatsapp.net') });
    } catch (e) {
      console.error('[quizlb]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
