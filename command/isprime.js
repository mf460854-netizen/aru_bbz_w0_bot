const f = require('../lib/cmd-factory');
module.exports = f.tool('isprime', 'tools', 'tool: isprime', (args) => { const n = Number(args[0]); if (n < 2) return 'no'; for (let i = 2; i * i <= n; i++) if (n % i === 0) return 'no'; return 'yes'; });
