const f = require('../lib/cmd-factory');
module.exports = f.tool('min', 'tools', 'tool: min', (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return n.length ? `min = ${Math.min(...n)}` : 'no numbers'; });
