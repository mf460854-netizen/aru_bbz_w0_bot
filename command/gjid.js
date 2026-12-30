const f = require('../lib/cmd-factory');
module.exports = f.group('gjid', 'group', 'show group jid', (ctx) => ctx.jid);
