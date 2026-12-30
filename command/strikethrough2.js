const f = require('../lib/cmd-factory');
module.exports = f.text('strikethrough2', 'text', 'text transform', (s) => '~' + s + '~');
