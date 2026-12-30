const f = require('../lib/cmd-factory');
module.exports = f.tool('pid', 'utility', 'pid', () => String(process.pid));
