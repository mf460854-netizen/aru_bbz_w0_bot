const f = require('../lib/cmd-factory');
module.exports = f.tool('today', 'utility', 'today', () => new Date().toDateString());
