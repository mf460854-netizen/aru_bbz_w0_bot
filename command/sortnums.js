const f = require('../lib/cmd-factory');
module.exports = f.tool('sortnums', 'tools', 'tool: sortnums', (args) => { const n = args.map(Number).filter((x) => !isNaN(x)).sort((a, b) => a - b); return n.join(' '); });
