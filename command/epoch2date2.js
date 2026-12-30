const f = require('../lib/cmd-factory');
module.exports = f.tool('epoch2date2', 'tools', 'tool: epoch2date2', (args) => { const t = Number(args[0]); return Number.isFinite(t) ? new Date(t * 1000).toUTCString() : 'invalid'; });
