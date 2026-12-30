const f = require('../lib/cmd-factory');
module.exports = f.tool('milestokm', 'tools', 'convert: milestokm', (args) => { const m = Number(args[0]); return Number.isFinite(m) ? `${(m * 1.60934).toFixed(2)} km` : 'usage: .milestokm <mi>'; });
