const f = require('../lib/cmd-factory');
module.exports = f.tool('dice20b', 'tools', 'tool: dice20b', () => String(Math.floor(Math.random() * 20) + 1));
