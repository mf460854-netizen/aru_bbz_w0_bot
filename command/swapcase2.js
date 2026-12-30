const f = require('../lib/cmd-factory');
module.exports = f.text('swapcase2', 'text', 'text transform', (s) => [...s].map((c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''));
