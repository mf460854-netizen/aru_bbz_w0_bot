// auto-added: .redeem — redeem a premium code  .redeem <code>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'redeem',
  alias: ['activate','usecode'],
  category: 'member',
  description: 'redeem a premium code  .redeem <code>',
  run: async (ctx) => {
    try {
  const prem = require('../lib/premium'); const code = ctx.args[0];
  if (!code) return ctx.reply(theme.usageCard(ctx.prefix + 'redeem <code>'));
  const r = prem.redeem(code, ctx);
  if (!r.ok) return ctx.send({ text: theme.box('❌ ' + sc('failed'), [sc(r.why)]) });
  return ctx.send({ text: theme.box('💎 ' + sc('premium activated'), [r.type === 'group' ? '👥 ' + sc('this group') : '👤 @' + num(ctx.sender), '+' + r.days + ' ' + sc('days'), '⏳ ' + prem.leftText(r.until)]), mentions: [ctx.sender] });
    } catch (e) {
      console.error('[redeem]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
