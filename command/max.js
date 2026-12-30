const f = require('../lib/cmd-factory');
module.exports = f.tool('max', 'tools', 'tool: max', (args) => { const n = args.map(Number).filter((x) => !isNaN(x)); return n.length ? `max = ${Math.max(...n)}` : 'no numbers'; });
