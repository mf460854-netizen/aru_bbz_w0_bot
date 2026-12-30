// auto-added: .lockdown — raid mode: only admins can chat  .lockdown on|off
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const pack = require('../lib/antipack');
const { sc } = require('../lib/util');
const allowed = async (ctx) => perm.group(ctx) && (ctx.isOwner || (await perm.admin(ctx)));
const MODES = '<on|delete|warn|kick|off>';

module.exports = {
  name: 'lockdown',
  alias: ['raidmode','lockgroup'],
  category: 'protection',
  description: 'raid mode: only admins can chat  .lockdown on|off',
  run: async (ctx) => {
    try {
  if (!(await allowed(ctx))) return;
  const on = (ctx.args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(on)) return ctx.reply(theme.usageCard(ctx.prefix + 'lockdown on|off'));
  await ctx.sock.groupSettingUpdate(ctx.jid, on === 'on' ? 'announcement' : 'not_announcement');
  if (on === 'on') pack.apply(ctx.sessionId, ctx.jid, ['antilink', 'antigroup', 'antispam', 'antiflood', 'antibot'], 'kick');
  return ctx.send({ text: theme.box(on === 'on' ? '🚨 ' + sc('lockdown on') : '✅ ' + sc('lockdown off'), [on === 'on' ? sc('only admins can send messages now') + '\n' + sc('link / spam / flood / bot protections set to kick') : sc('everyone can send messages again')]) });
    } catch (e) {
      console.error('[lockdown]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
