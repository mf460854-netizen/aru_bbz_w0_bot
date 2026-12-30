const f = require('../lib/cmd-factory');
module.exports = f.text('camelcase2', 'text', 'text transform', (s) => s.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/^./, (c) => c.toLowerCase()));
