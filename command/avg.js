const f = require('../lib/cmd-factory');
module.exports = f.tool('avg', 'tools', 'tool: avg', (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return n.length ? `avg = ${(n.reduce((a, b) => a + b, 0) / n.length).toFixed(2)}` : 'no numbers'; });
