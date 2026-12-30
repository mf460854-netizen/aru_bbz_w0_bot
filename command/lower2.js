const f = require('../lib/cmd-factory');
module.exports = f.text('lower2', 'text', 'text transform', (s) => s.toLowerCase());
