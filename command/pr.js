// auto-added: .pr — show which protections are ON in this group
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const pack = require('../lib/antipack');
const { sc } = require('../lib/util');
const allowed = async (ctx) => perm.group(ctx) && (ctx.isOwner || (await perm.admin(ctx)));
const MODES = '<on|delete|warn|kick|off>';

module.exports = {
  name: 'pr',
  alias: ['protections','antistatus2','whatson'],
  category: 'protection',
  description: 'show which protections are ON in this group',
  run: async (ctx) => {
    try {
  if (!perm.group(ctx)) return;
  const s = pack.status(ctx.sessionId, ctx.jid);
  const rows = s.on.length ? s.on.map((x) => '🟢 ' + x.name + ' ➜ ' + x.mode) : ['🔴 ' + sc('nothing is on')];
  return ctx.send({ text: theme.box('🛡️ ' + sc('protections') + ' (' + s.on.length + '/' + (s.on.length + s.off.length) + ')', [...rows, '', '⚪ ' + s.off.length + ' ' + sc('are off'), s.locked ? '🔒 antilink ' + sc('locked on + kick') : '🔓 antilink ' + sc('not locked'), '', ctx.prefix + 'anti all kick · ' + ctx.prefix + 'antimedia warn · ' + ctx.prefix + 'protect high']) });
    } catch (e) {
      console.error('[pr]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
