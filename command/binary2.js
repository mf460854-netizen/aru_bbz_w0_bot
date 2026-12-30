const f = require('../lib/cmd-factory');
module.exports = f.text('binary2', 'text', 'text transform', (s) => s.split('').map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' '));
