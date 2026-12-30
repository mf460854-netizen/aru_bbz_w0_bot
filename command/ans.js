// auto-added: .ans — answer the running quiz  .ans a
const contest = require('../lib/contest');
const theme = require('../lib/theme');
const eco = require('../lib/economy');
const { sc, num } = require('../lib/util');
const L = ['A', 'B', 'C', 'D'];

module.exports = {
  name: 'ans',
  alias: ['answer','a','b','c','d'],
  category: 'game',
  description: 'answer the running quiz  .ans a',
  run: async (ctx) => {
    try {
  const letter = ['a', 'b', 'c', 'd'].includes(ctx.matched) ? ctx.matched : ctx.args[0];
  const r = contest.answer(ctx.jid, ctx.sender, letter);
  if (r.none) return ctx.reply('ℹ️ ' + sc('no quiz is running') + '  ➜  ' + ctx.prefix + 'quiz');
  if (r.bad) return ctx.reply(theme.usageCard(ctx.prefix + 'ans a|b|c|d'));
  if (r.already) return ctx.reply('🙅 ' + sc('you already tried this question'));
  if (r.wrong) return ctx.sock.sendMessage(ctx.jid, { react: { text: '❌', key: ctx.msg.key } }).catch(() => {});
  await ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
  return ctx.send({ text: theme.box('🎉 ' + sc('correct'), ['@' + num(ctx.sender) + ' ' + sc('got it in') + ' ' + r.secs + 's', L[r.item.answer] + ') ' + r.item.options[r.item.answer], '', '+' + r.pts + ' ' + sc('points') + '  •  ' + sc('week total') + ': ' + r.total, ctx.prefix + 'quizlb']), mentions: [ctx.sender] });
    } catch (e) {
      console.error('[ans]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
