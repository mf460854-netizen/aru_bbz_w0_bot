// auto-added: .protect — ready-made protection tiers  .protect low|medium|high|max [warn|kick|delete]
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const pack = require('../lib/antipack');
const { sc } = require('../lib/util');
const allowed = async (ctx) => perm.group(ctx) && (ctx.isOwner || (await perm.admin(ctx)));
const MODES = '<on|delete|warn|kick|off>';

module.exports = {
  name: 'protect',
  alias: ['protectlevel','securitylevel'],
  category: 'protection',
  description: 'ready-made protection tiers  .protect low|medium|high|max [warn|kick|delete]',
  run: async (ctx) => {
    try {
  if (!(await allowed(ctx))) return;
  const lvl = (ctx.args[0] || '').toLowerCase(); if (!pack.TIERS[lvl]) return ctx.reply(theme.usageCard(ctx.prefix + 'protect low|medium|high|max [warn|kick|delete]'));
  const mode = pack.modeOf(ctx.args[1]) || 'warn'; if (mode === 'off') return ctx.reply(theme.usageCard(ctx.prefix + 'protect ' + lvl + ' [warn|kick|delete]'));
  const n = pack.apply(ctx.sessionId, ctx.jid, pack.TIERS[lvl], mode);
  return ctx.send({ text: theme.box('🛡️ ' + sc('protect') + ' ' + lvl.toUpperCase(), ['✅ ' + n + ' ' + sc('protections') + ' ➜ ' + sc(mode), '🔒 antilink ➜ ' + sc('always on + kick')]) });
    } catch (e) {
      console.error('[protect]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
