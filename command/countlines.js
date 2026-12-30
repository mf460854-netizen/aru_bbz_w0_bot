const f = require('../lib/cmd-factory');
module.exports = f.tool('countlines', 'tools', 'tool: countlines', (args) => `📝 ${(args.join(' ').split('\n')).length} lines`);
