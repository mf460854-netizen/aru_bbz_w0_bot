// .automationlog — owner: recent Automation Studio activity (reminders, schedules, rules, reports)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const auto = require('../lib/automation');
const { sc } = require('../lib/util');

module.exports = {
  name: 'automationlog',
  alias: ['autolog'],
  category: 'owner',
  description: 'owner: recent automation activity log',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const rows = auto.recent(20);
    return ctx.send({ text: theme.box('📜 ' + sc('automation log'), rows.length ? rows.map((r) => `${new Date(r.at).toLocaleString()} [${r.kind}] ${r.detail}`) : [sc('no activity yet')]) });
  }
};
