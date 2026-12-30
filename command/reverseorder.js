const f = require('../lib/cmd-factory');
module.exports = f.tool('reverseorder', 'tools', 'tool: reverseorder', (args) => args.slice().reverse().join(' '));
