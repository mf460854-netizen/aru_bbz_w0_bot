// auto-added: .antimedia — all media protections at once  .antimedia <on|delete|warn|kick|off>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const pack = require('../lib/antipack');
const { sc } = require('../lib/util');
const allowed = async (ctx) => perm.group(ctx) && (ctx.isOwner || (await perm.admin(ctx)));
const MODES = '<on|delete|warn|kick|off>';

module.exports = {
  name: 'antimedia',
  alias: ['mediaanti','antiallmedia'],
  category: 'protection',
  description: 'all media protections at once  .antimedia <on|delete|warn|kick|off>',
  run: async (ctx) => {
    try {
  if (!(await allowed(ctx))) return;
  const mode = pack.modeOf(ctx.args[0]);
  if (!mode) return ctx.reply(theme.usageCard(ctx.prefix + 'antimedia ' + MODES));
  const n = pack.apply(ctx.sessionId, ctx.jid, pack.MEDIA, mode);
  return ctx.send({ text: theme.box('🖼️ ' + sc('anti media'), ['✅ ' + n + ' ' + sc('media protections') + ' ➜ ' + sc(mode), '• ' + pack.MEDIA.map((x) => x.replace('anti', '')).join(', '), '🔒 antilink ➜ ' + sc('always on + kick')]) });
    } catch (e) {
      console.error('[antimedia]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
