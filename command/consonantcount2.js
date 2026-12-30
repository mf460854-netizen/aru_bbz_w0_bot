const f = require('../lib/cmd-factory');
module.exports = f.text('consonantcount2', 'text', 'text transform', (s) => `${(s.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []).length} consonants`);
