const f = require('../lib/cmd-factory');
module.exports = f.tool('dice6b', 'tools', 'tool: dice6b', () => String(Math.floor(Math.random() * 6) + 1));
