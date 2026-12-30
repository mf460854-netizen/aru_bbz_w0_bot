const f = require('../lib/cmd-factory');
module.exports = f.tool('epochms', 'tools', 'tool: epochms', () => String(Date.now()));
