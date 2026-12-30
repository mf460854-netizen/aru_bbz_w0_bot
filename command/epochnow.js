const f = require('../lib/cmd-factory');
module.exports = f.tool('epochnow', 'tools', 'tool: epochnow', () => String(Math.floor(Date.now() / 1000)));
