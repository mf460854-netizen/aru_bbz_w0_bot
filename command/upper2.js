const f = require('../lib/cmd-factory');
module.exports = f.text('upper2', 'text', 'text transform', (s) => s.toUpperCase());
