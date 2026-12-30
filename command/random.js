const f = require('../lib/cmd-factory');
module.exports = f.tool('random', 'utility', 'random', () => Math.random().toString());
