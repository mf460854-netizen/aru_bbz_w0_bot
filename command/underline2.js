const f = require('../lib/cmd-factory');
module.exports = f.text('underline2', 'text', 'text transform', (s) => '_' + s + '_');
