const f = require('../lib/cmd-factory');
module.exports = f.text('fancy2', 'text', 'text transform', (s) => [...s].map((c) => c.charCodeAt(0)).join(' '));
