const f = require('../lib/cmd-factory');
module.exports = f.text('slug2', 'text', 'text transform', (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
