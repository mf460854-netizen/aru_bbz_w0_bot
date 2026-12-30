// auto-added: .delpremium — remove premium  .delpremium <number|groupjid>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'delpremium',
  alias: ['removepremium','revokepremium'],
  category: 'owner',
  description: 'remove premium  .delpremium <number|groupjid>',
  run: async (ctx) => {
    try {
  if (!perm.owner(ctx)) return;
  const t = ctx.args[0]; if (!t) return ctx.reply(theme.usageCard(ctx.prefix + 'delpremium <number|groupjid>'));
  return ctx.reply(require('../lib/premium').revoke(t) ? '✅ ' + sc('premium removed') : 'ℹ️ ' + sc('they had no premium'));
    } catch (e) {
      console.error('[delpremium]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
