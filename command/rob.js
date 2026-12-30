// auto-added economy: .rob — try to rob someone (30 min cooldown)
const eco = require('../lib/economy');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const C = '🪙';
const card = (ctx, title, lines) => ctx.send({ text: theme.box(title, lines), mentions: [ctx.sender] });
const usage = (ctx, s) => ctx.reply(theme.usageCard(ctx.prefix + ctx.matched + ' ' + s));

module.exports = {
  name: 'rob',
  alias: ['steal'],
  category: 'economy',
  description: 'try to rob someone (30 min cooldown)',
  run: async (ctx) => {
    try {
  const me = num(ctx.sender), to = eco.targetOf(ctx), u = eco.user(me), wait = 1800000 - (Date.now() - u.lastRob);
  if (!to || to === me) return usage(ctx, '@user');
  if (wait > 0) return card(ctx, '⏳ ' + sc('police is watching'), [sc('wait') + ' ' + eco.left(wait)]);
  const v = eco.user(to); if (v.coins < 100) return card(ctx, '😅', [sc('target is too poor (bank is safe)')]);
  if (u.coins < 100) return card(ctx, '😅', [sc('you need at least 100 coins')]);
  u.lastRob = Date.now();
  if (Math.random() < 0.35) { const g = Math.floor(v.coins * (eco.rnd(10, 25) / 100)); eco.add(to, -g); eco.add(me, g); return ctx.send({ text: theme.box('🥷 ' + sc('robbery success'), ['@' + me + ' ' + sc('stole'), eco.fmt(g) + ' ' + C + ' ' + sc('from') + ' @' + to]), mentions: [ctx.sender, to + '@s.whatsapp.net'] }); }
  const fine = Math.floor(u.coins * 0.15); eco.add(me, -fine);
  return card(ctx, '🚓 ' + sc('caught'), [sc('fine') + ' : ' + eco.fmt(fine) + ' ' + C]);
    } catch (e) {
      console.error('[rob]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong'));
    }
  }
};
