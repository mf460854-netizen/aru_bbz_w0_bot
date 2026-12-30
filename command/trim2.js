const f = require('../lib/cmd-factory');
module.exports = f.text('trim2', 'text', 'text transform', (s) => s.trim().replace(/\s+/g, ' '));
