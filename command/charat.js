const f = require('../lib/cmd-factory');
module.exports = f.tool('charat', 'tools', 'tool: charat', (args) => { const s = args.slice(1).join(' '); const i = Number(args[0]); return s[i - 1] || '—'; });
