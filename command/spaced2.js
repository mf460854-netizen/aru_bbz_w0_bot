const f = require('../lib/cmd-factory');
module.exports = f.text('spaced2', 'text', 'text transform', (s) => s.split('').join(' '));
