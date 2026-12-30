const f = require('../lib/cmd-factory');
module.exports = f.text('snakecase2', 'text', 'text transform', (s) => s.replace(/\s+/g, '_').replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()).replace(/^_/, '').toLowerCase());
