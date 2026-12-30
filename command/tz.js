const f = require('../lib/cmd-factory');
module.exports = f.tool('tz', 'utility', 'tz', () => Intl.DateTimeFormat().resolvedOptions().timeZone);
