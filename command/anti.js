// auto-added: .anti — turn EVERY anti-feature on/off at once  .anti all <on|delete|warn|kick|off>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const pack = require('../lib/antipack');
const { sc } = require('../lib/util');
const allowed = async (ctx) => perm.group(ctx) && (ctx.isOwner || (await perm.admin(ctx)));
const MODES = '<on|delete|warn|kick|off>';

module.exports = {
  name: 'anti',
  alias: ['antiall'],
  category: 'protection',
  description: 'turn EVERY anti-feature on/off at once  .anti all <on|delete|warn|kick|off>',
  run: async (ctx) => {
    try {
  if (!(await allowed(ctx))) return;
  const a0 = (ctx.args[0] || '').toLowerCase();
  if (a0 === 'unlock') { if (!ctx.isOwner) return; pack.unlock(ctx.sessionId, ctx.jid); return ctx.reply('🔓 ' + sc('antilink lock removed')); }
  const arg = ctx.matched === 'antiall' ? ctx.args[0] : ctx.args[1];
  const mode = pack.modeOf(arg);
  if (a0 !== 'all' && ctx.matched !== 'antiall' || !mode) return ctx.reply(theme.usageCard(ctx.prefix + 'anti all ' + MODES + '\n' + ctx.prefix + 'anti unlock  (' + sc('owner') + ')'));
  const n = pack.apply(ctx.sessionId, ctx.jid, pack.ALL, mode);
  return ctx.send({ text: theme.box('🛡️ ' + sc('anti all'), ['✅ ' + n + ' ' + sc('protections') + ' ➜ ' + sc(mode), '🔒 antilink ➜ ' + sc('always on + kick'), '', ctx.prefix + 'pr  ' + sc('shows what is on')]) });
    } catch (e) {
      console.error('[anti]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
