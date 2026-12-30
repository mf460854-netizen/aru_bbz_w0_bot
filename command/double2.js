const f = require('../lib/cmd-factory');
module.exports = f.text('double2', 'text', 'text transform', (s) => [...s].map((c) => c + c).join(''));
