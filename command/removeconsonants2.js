const f = require('../lib/cmd-factory');
module.exports = f.text('removeconsonants2', 'text', 'text transform', (s) => s.replace(/[bcdfghjklmnpqrstvwxyz]/gi, ''));
