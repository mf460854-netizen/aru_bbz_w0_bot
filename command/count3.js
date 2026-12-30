const f = require('../lib/cmd-factory');
module.exports = f.text('count3', 'text', 'text transform', (s) => `📝 ${s.length} chars · ${s.trim().split(/\s+/).filter(Boolean).length} words`);
