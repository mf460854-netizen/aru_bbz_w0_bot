const f = require('../lib/cmd-factory');
module.exports = f.text('nospace2', 'text', 'text transform', (s) => s.replace(/\s+/g, ''));
