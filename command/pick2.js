const f = require('../lib/cmd-factory');
module.exports = f.tool('pick2', 'tools', 'tool: pick2', (args) => { const a = args.filter(Boolean); return a.length ? a[Math.floor(Math.random() * a.length)] : 'nothing to pick'; });
