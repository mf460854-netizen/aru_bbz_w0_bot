const f = require('../lib/cmd-factory');
module.exports = f.tool('platform', 'utility', 'platform', () => process.platform);
