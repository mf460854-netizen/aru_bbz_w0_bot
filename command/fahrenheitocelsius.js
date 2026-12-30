const f = require('../lib/cmd-factory');
module.exports = f.tool('fahrenheitocelsius', 'tools', 'convert: fahrenheitocelsius', (args) => { const f = Number(args[0]); return Number.isFinite(f) ? `${((f - 32) * 5/9).toFixed(1)} °C` : 'usage: .fahrenheitocelsius <F>'; });
