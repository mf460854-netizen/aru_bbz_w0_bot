const f = require('../lib/cmd-factory');
module.exports = f.text('removevowels2', 'text', 'text transform', (s) => s.replace(/[aeiou]/gi, ''));
