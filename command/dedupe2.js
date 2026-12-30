const f = require('../lib/cmd-factory');
module.exports = f.text('dedupe2', 'text', 'text transform', (s) => [...new Set(s.split(/\s+/))].join(' '));
