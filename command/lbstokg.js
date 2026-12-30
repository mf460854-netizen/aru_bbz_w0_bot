const f = require('../lib/cmd-factory');
module.exports = f.tool('lbstokg', 'tools', 'convert: lbstokg', (args) => { const l = Number(args[0]); return Number.isFinite(l) ? `${(l / 2.20462).toFixed(2)} kg` : 'usage: .lbstokg <lbs>'; });
