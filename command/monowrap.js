const f = require('../lib/cmd-factory');
module.exports = f.text('monowrap', 'text', 'text transform', (s) => '`' + s + '`');
