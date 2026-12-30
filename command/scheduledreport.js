// .scheduledreport <HH:MM>|off — owner: send a daily server report to the private monitor bot
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const auto = require('../lib/automation');
const { sc } = require('../lib/util');

module.exports = {
  name: 'scheduledreport',
  alias: ['dailyreport'],
  category: 'owner',
  description: 'owner: daily server report to the monitor bot  .scheduledreport 08:00 | off',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const arg = ctx.raw.trim();
    if (!arg) { const c = auto.scheduledReport(); return ctx.send({ text: theme.box('📊 ' + sc('scheduled report'), [c ? `${sc('daily at')} ${String(c.hh).padStart(2, '0')}:${String(c.mm).padStart(2, '0')}` : sc('off'), '', ctx.prefix + 'scheduledreport 08:00', ctx.prefix + 'scheduledreport off']) }); }
    if (arg.toLowerCase() === 'off') { auto.clearScheduledReport(); return ctx.reply('✅ ' + sc('scheduled report turned off')); }
    const m = arg.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
    if (!m) return ctx.reply(theme.usageCard(ctx.prefix + 'scheduledreport 08:00'));
    auto.setScheduledReport(Number(m[1]), Number(m[2]));
    return ctx.reply(`✅ ${sc('daily server report will go to the monitor bot at')} ${arg}`);
  }
};
