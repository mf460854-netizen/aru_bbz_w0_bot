const f = require('../lib/cmd-factory');
module.exports = f.tool('randpin2', 'tools', 'tool: randpin2', () => String(Math.floor(1000 + Math.random() * 9000)));
