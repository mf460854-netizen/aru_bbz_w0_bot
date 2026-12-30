const f = require('../lib/cmd-factory');
module.exports = f.tool('utc', 'utility', 'utc', () => new Date().toUTCString());
