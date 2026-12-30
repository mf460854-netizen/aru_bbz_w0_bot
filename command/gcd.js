const f = require('../lib/cmd-factory');
module.exports = f.tool('gcd', 'tools', 'tool: gcd', (args) => { const g = (a, b) => b ? g(b, a % b) : a; return String(g(Math.abs(Number(args[0]) || 0), Math.abs(Number(args[1]) || 0))); });
