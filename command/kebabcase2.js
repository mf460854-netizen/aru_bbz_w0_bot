const f = require('../lib/cmd-factory');
module.exports = f.text('kebabcase2', 'text', 'text transform', (s) => s.replace(/\s+/g, '-').replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()).replace(/^-/, '').toLowerCase());
