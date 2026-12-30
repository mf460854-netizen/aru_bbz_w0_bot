const f = require('../lib/cmd-factory');
module.exports = f.tool('repeattext', 'tools', 'tool: repeattext', (args) => { const n = Number(args[0]) || 1; return args.slice(1).join(' ').repeat(n); });
