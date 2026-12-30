const f = require('../lib/cmd-factory');
module.exports = f.tool('sum', 'tools', 'tool: sum', (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return `sum = ${n.reduce((a, b) => a + b, 0)}`; });
