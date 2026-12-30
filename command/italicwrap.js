const f = require('../lib/cmd-factory');
module.exports = f.text('italicwrap', 'text', 'text transform', (s) => '_' + s + '_');
