const f = require('../lib/cmd-factory');
module.exports = f.text('repeat2', 'text', 'text transform', (s) => s + ' ' + s);
