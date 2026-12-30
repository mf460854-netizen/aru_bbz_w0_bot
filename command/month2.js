const f = require('../lib/cmd-factory');
module.exports = f.tool('month2', 'utility', 'month2', () => new Date().toLocaleString('default', { month: 'long' }));
