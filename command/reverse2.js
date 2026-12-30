const f = require('../lib/cmd-factory');
module.exports = f.text('reverse2', 'text', 'text transform', (s) => [...s].reverse().join(''));
