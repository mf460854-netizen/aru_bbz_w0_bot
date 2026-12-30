const f = require('../lib/cmd-factory');
module.exports = f.tool('randnum', 'tools', 'tool: randnum', (args) => { const a = Number(args[0]) || 1; const b = Number(args[1]) || 100; return Math.floor(Math.random() * (b - a + 1)) + a; });
