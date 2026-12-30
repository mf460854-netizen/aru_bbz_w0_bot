const f = require('../lib/cmd-factory');
module.exports = f.text('expand2', 'text', 'text transform', (s) => [...s].join(' '));
