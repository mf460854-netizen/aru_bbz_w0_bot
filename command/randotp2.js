const f = require('../lib/cmd-factory');
module.exports = f.tool('randotp2', 'tools', 'tool: randotp2', () => String(Math.floor(100000 + Math.random() * 900000)));
