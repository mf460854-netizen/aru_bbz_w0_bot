const f = require('../lib/cmd-factory');
module.exports = f.tool('fibonacci', 'tools', 'tool: fibonacci', (args) => { const n = Math.min(30, Math.max(1, Number(args[0]) || 10)); const f = [0, 1]; for (let i = 2; i < n; i++) f[i] = f[i - 1] + f[i - 2]; return f.slice(0, n).join(', '); });
