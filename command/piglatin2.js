const f = require('../lib/cmd-factory');
module.exports = f.text('piglatin2', 'text', 'text transform', (s) => s.split(/\s+/).map((w) => /^[aeiou]/i.test(w) ? w + 'way' : w.slice(1) + w[0] + 'ay').join(' '));
