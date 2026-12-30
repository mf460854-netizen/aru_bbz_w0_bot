const f = require('../lib/cmd-factory');
module.exports = f.text('repeat3b', 'text', 'text transform', (s) => s.repeat(3));
