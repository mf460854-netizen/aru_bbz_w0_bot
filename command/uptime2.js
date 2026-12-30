const f = require('../lib/cmd-factory');
module.exports = f.tool('uptime2', 'utility', 'uptime2', () => { const t = Math.floor(process.uptime()); const h = Math.floor(t/3600), m = Math.floor((t%3600)/60), s = t%60; return `${h}h ${m}m ${s}s`; });
