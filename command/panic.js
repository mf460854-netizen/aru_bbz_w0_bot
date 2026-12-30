// auto-added: .panic — emergency button: lockdown + every protection on kick  .panic on|off
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const pack = require('../lib/antipack');
const { sc } = require('../lib/util');
const allowed = async (ctx) => perm.group(ctx) && (ctx.isOwner || (await perm.admin(ctx)));
const MODES = '<on|delete|warn|kick|off>';

module.exports = {
  name: 'panic',
  alias: ['emergency'],
  category: 'protection',
  description: 'emergency button: lockdown + every protection on kick  .panic on|off',
  run: async (ctx) => {
    try {
  if (!(await allowed(ctx))) return;
  const on = (ctx.args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(on)) return ctx.reply(theme.usageCard(ctx.prefix + 'panic on|off'));
  await ctx.sock.groupSettingUpdate(ctx.jid, on === 'on' ? 'announcement' : 'not_announcement');
  pack.apply(ctx.sessionId, ctx.jid, pack.ALL, on === 'on' ? 'kick' : 'off');
  return ctx.send({ text: theme.box(on === 'on' ? '🆘 ' + sc('panic mode on') : '✅ ' + sc('panic mode off'), [on === 'on' ? sc('group locked + every protection on kick') : sc('group opened + protections off (antilink stays on)')]) });
    } catch (e) {
      console.error('[panic]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
