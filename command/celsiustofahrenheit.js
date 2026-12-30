const f = require('../lib/cmd-factory');
module.exports = f.tool('celsiustofahrenheit', 'tools', 'convert: celsiustofahrenheit', (args) => { const c = Number(args[0]); return Number.isFinite(c) ? `${(c * 9/5 + 32).toFixed(1)} °F` : 'usage: .celsiustofahrenheit <C>'; });
