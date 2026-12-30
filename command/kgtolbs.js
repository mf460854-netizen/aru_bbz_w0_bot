const f = require('../lib/cmd-factory');
module.exports = f.tool('kgtolbs', 'tools', 'convert: kgtolbs', (args) => { const k = Number(args[0]); return Number.isFinite(k) ? `${(k * 2.20462).toFixed(2)} lbs` : 'usage: .kgtolbs <kg>'; });
