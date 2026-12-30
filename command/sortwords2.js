const f = require('../lib/cmd-factory');
module.exports = f.text('sortwords2', 'text', 'text transform', (s) => s.split(/\s+/).sort().join(' '));
