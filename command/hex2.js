const f = require('../lib/cmd-factory');
module.exports = f.text('hex2', 'text', 'text transform', (s) => s.split('').map((c) => c.charCodeAt(0).toString(16)).join(' '));
