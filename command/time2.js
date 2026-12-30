const f = require('../lib/cmd-factory');
module.exports = f.tool('time2', 'utility', 'time2', () => new Date().toLocaleTimeString());
