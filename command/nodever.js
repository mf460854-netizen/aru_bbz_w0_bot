const f = require('../lib/cmd-factory');
module.exports = f.tool('nodever', 'utility', 'nodever', () => process.version);
