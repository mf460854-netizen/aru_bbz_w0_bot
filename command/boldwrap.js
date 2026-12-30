const f = require('../lib/cmd-factory');
module.exports = f.text('boldwrap', 'text', 'text transform', (s) => '*' + s + '*');
