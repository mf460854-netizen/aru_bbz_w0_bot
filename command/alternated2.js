const f = require('../lib/cmd-factory');
module.exports = f.text('alternated2', 'text', 'text transform', (s) => [...s].map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join(''));
