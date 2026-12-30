const f = require('../lib/cmd-factory');
module.exports = f.tool('day2', 'utility', 'day2', () => new Date().toLocaleString('default', { weekday: 'long' }));
