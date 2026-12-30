// auto-added: .addpremium — give premium directly  .addpremium <number|groupjid> <days>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'addpremium',
  alias: ['grantpremium'],
  category: 'owner',
  description: 'give premium directly  .addpremium <number|groupjid> <days>',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const [t, d] = ctx.args; const days = parseInt(d, 10);
  if (!t || !days) return ctx.reply(theme.usageCard(ctx.prefix + 'addpremium <number|groupjid> <days>'));
  const prem = require('../lib/premium'); const until = prem.grant(t, days);
  return ctx.reply('✅ ' + sc('premium until') + ' : ' + prem.leftText(until));
    } catch (e) {
      console.error('[addpremium]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
