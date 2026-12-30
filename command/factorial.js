const f = require('../lib/cmd-factory');
module.exports = f.tool('factorial', 'tools', 'tool: factorial', (args) => { const n = Math.min(20, Math.max(0, Number(args[0]) || 0)); let r = 1; for (let i = 2; i <= n; i++) r *= i; return String(r); });
