const f = require('../lib/cmd-factory');
module.exports = f.tool('charcode', 'tools', 'tool: charcode', (args) => String(args.join(' ')[0]?.charCodeAt(0) || ''));
