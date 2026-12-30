// .seclog — owner: recent security audit log (failed logins, panel actions, unauthorized access)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const security = require('../lib/security');
const { sc } = require('../lib/util');

module.exports = {
  name: 'seclog',
  alias: ['auditlog', 'securitylog'],
  category: 'owner',
  description: 'owner: recent security audit log',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const rows = security.recent(25);
    return ctx.send({ text: theme.box('🛡 ' + sc('security audit log'), rows.length ? rows : [sc('no events recorded yet')]) });
  }
};
