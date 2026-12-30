// auto-added: .quizlb2 — weekly quiz leaderboard (web view)
const contest = require('../lib/contest');
const theme = require('../lib/theme');
const eco = require('../lib/economy');
const { sc, num } = require('../lib/util');
const L = ['A', 'B', 'C', 'D'];

module.exports = {
  name: 'quizlb2',
  alias: ['weeklyweb','leaderboard2'],
  category: 'game',
  description: 'weekly quiz leaderboard (web view)',
  run: async (ctx) => {
    try {
  if (!ctx.isGroup) return ctx.reply('ℹ️ ' + sc('use this in a group'));
  const webcmd = require('../lib/webcmd'); const pages = require('../lib/webpages'); const b = contest.board(ctx.jid, 10); const name = webcmd.botName(ctx); const m = ['🥇', '🥈', '🥉'];
  const page = () => pages.infoPage({ botName: name, icon: '🏆', title: 'Weekly Quiz', sub: contest.weekKey(), pills: ['resets in ' + contest.daysLeft() + ' days', 'prizes ' + contest.PRIZES.join(' / ')],
    sections: [{ title: 'Top players', lines: b.length ? b.map((x, i) => [(m[i] || (i + 1) + '.') + ' +' + x.id, x.pts + ' pts', i < 3 ? 'gold' : '']) : [['nobody yet', '—']] }, { title: 'How to win', rows: [['1', ctx.prefix + 'quiz'], ['2', ctx.prefix + 'ans a|b|c|d'], ['3', 'Top 3 get coins every Monday 🪙']] }],
    buttons: [{ label: '🧠 ' + ctx.prefix + 'quiz', copy: ctx.prefix + 'quiz' }, { label: '🏆 ' + ctx.prefix + 'quizlb', copy: ctx.prefix + 'quizlb' }] });
  return webcmd.reply(ctx, page, '🏆 ' + sc('weekly quiz'), b.map((x, i) => (i + 1) + '. +' + x.id + ' — ' + x.pts));
    } catch (e) {
      console.error('[quizlb2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
