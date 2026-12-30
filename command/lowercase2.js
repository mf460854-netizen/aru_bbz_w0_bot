const f = require('../lib/cmd-factory');
module.exports = f.tool('lowercase2', 'tools', 'tool: lowercase2', (args) => args.join(' ').toLowerCase());
