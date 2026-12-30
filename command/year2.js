const f = require('../lib/cmd-factory');
module.exports = f.tool('year2', 'utility', 'year2', () => String(new Date().getFullYear()));
