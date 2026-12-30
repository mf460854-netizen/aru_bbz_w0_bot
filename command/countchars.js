const f = require('../lib/cmd-factory');
module.exports = f.tool('countchars', 'tools', 'tool: countchars', (args) => `📝 ${(args.join(' ')).length} characters`);
