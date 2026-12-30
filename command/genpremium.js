// auto-added: .genpremium — generate premium codes (owner)  .genpremium <days> [user|group] [count]
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'genpremium',
  alias: ['makepremium','newcode'],
  category: 'owner',
  description: 'generate premium codes (owner)  .genpremium <days> [user|group] [count]',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const prem = require('../lib/premium'); const days = parseInt(ctx.args[0], 10);
  if (!days || days < 1) return ctx.reply(theme.usageCard(ctx.prefix + 'genpremium <days> [user|group] [count]'));
  const type = (ctx.args[1] || 'user').toLowerCase() === 'group' ? 'group' : 'user';
  const codes = prem.gen(days, type, Math.max(1, parseInt(ctx.args[2], 10) || 1), num(ctx.sender));
  return ctx.send({ text: theme.box('💎 ' + sc('premium codes'), [days + ' ' + sc('days') + ' • ' + sc(type), '', ...codes, '', ctx.prefix + 'redeem <code>']) });
    } catch (e) {
      console.error('[genpremium]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
