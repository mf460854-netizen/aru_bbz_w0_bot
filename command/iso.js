const f = require('../lib/cmd-factory');
module.exports = f.tool('iso', 'utility', 'iso', () => new Date().toISOString());
