const f = require('../lib/cmd-factory');
module.exports = f.tool('uppercase2', 'tools', 'tool: uppercase2', (args) => args.join(' ').toUpperCase());
