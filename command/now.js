const f = require('../lib/cmd-factory');
module.exports = f.tool('now', 'utility', 'now', () => new Date().toString());
