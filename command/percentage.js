const f = require('../lib/cmd-factory');
module.exports = f.tool('percentage', 'tools', 'tool: percentage', (args) => { const a = Number(args[0]); const b = Number(args[1]); return a && b ? `${(a / b * 100).toFixed(2)}%` : 'usage: .percentage <part> <total>'; });
