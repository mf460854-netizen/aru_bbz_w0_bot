const f = require('../lib/cmd-factory');
module.exports = f.text('titlecase2', 'text', 'text transform', (s) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()));
