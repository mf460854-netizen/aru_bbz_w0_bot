const f = require('../lib/cmd-factory');
module.exports = f.text('vowelcount2', 'text', 'text transform', (s) => `${(s.match(/[aeiou]/gi) || []).length} vowels`);
