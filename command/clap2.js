const f = require('../lib/cmd-factory');
module.exports = f.text('clap2', 'text', 'text transform', (s) => s.split(/\s+/).join(' 👏 '));
