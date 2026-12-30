// auto-added: .quiz — start a quiz question — first right answer wins points  .quiz
const contest = require('../lib/contest');
const theme = require('../lib/theme');
const eco = require('../lib/economy');
const { sc, num } = require('../lib/util');
const L = ['A', 'B', 'C', 'D'];

module.exports = {
  name: 'quiz',
  alias: ['question','qz'],
  category: 'game',
  description: 'start a quiz question — first right answer wins points  .quiz',
  run: async (ctx) => {
    try {
  const r = contest.ask(ctx.jid, ctx.sessionId, (item) => ctx.sock.sendMessage(ctx.jid, { text: theme.box('⌛ ' + sc('time is up'), [sc('the answer was') + ': ' + L[item.answer] + ') ' + item.options[item.answer]]) }).catch(() => {}));
  if (r.busy) return ctx.reply('⏳ ' + sc('a question is already running') + ' (' + r.left + 's)');
  const q = r.q;
  return ctx.send({ text: theme.box('🧠 ' + sc('quiz time'), ['❓ ' + q.q, '', ...q.options.map((o, i) => L[i] + ') ' + o), '', '⏱ 45s  •  🏆 +10..15 ' + sc('points'), ctx.prefix + 'ans a|b|c|d']) });
    } catch (e) {
      console.error('[quiz]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
