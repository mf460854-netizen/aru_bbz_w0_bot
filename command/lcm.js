const f = require('../lib/cmd-factory');
module.exports = f.tool('lcm', 'tools', 'tool: lcm', (args) => { const a = Math.abs(Number(args[0]) || 1); const b = Math.abs(Number(args[1]) || 1); const g = (x, y) => y ? g(y, x % y) : x; return String((a * b) / g(a, b)); });
