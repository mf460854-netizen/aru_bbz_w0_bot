// auto-added economy: .paycoins — send coins  .pay @user <amount>
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'paycoins',
  alias: ['pay','givecoins'],
  category: 'economy',
  description: 'send coins  .pay @user <amount>',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), to = eco.targetOf(ctx), u = eco.user(me);
  const n = eco.amountOf(ctx.args.find((a) => /^(\d|all|half)/i.test(a)), u.coins);
  if (!to || !n) return usage(ctx, '@user <amount>');
  if (to === me) return card(ctx, '🤨', [sc('you cannot pay yourself')]);
  if (n > u.coins) return card(ctx, '❌ ' + sc('not enough coins'), [C + ' ' + eco.fmt(u.coins)]);
  eco.add(me, -n); eco.add(to, n);
  return ctx.send({ text: theme.box('💸 ' + sc('payment sent'), ['@' + me + ' ➜ @' + to, eco.fmt(n) + ' ' + C]), mentions: [ctx.sender, to + '@s.whatsapp.net'] });
    } catch (e) {
      console.error('[paycoins]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
