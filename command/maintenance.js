// .maintenance on|off — owner: emergency mode — only the owner gets bot replies while it's on
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const security = require('../lib/security');
const { sc } = require('../lib/util');

module.exports = {
  name: 'maintenance',
  alias: ['emergencymode', 'lockdown'],
  category: 'owner',
  description: 'owner: emergency mode — only you get replies while it\'s on  .maintenance on|off',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const arg = ctx.raw.trim().toLowerCase();
    if (!['on', 'off'].includes(arg)) return ctx.send({ text: theme.box('🛡 ' + sc('maintenance mode'), [`${sc('status')}: ${security.maintenanceOn() ? '🔴 on (only you get replies)' : '🟢 off'}`, '', ctx.prefix + 'maintenance on', ctx.prefix + 'maintenance off']) });
    security.setMaintenance(arg === 'on');
    return ctx.reply(arg === 'on' ? '🛡 ' + sc('maintenance mode is ON — only you will get replies until you turn it off') : '✅ ' + sc('maintenance mode is off, bot is back to normal'));
  }
};
