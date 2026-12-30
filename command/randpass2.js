const f = require('../lib/cmd-factory');
module.exports = f.tool('randpass2', 'tools', 'tool: randpass2', () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; let p = ''; for (let i = 0; i < 12; i++) p += c[Math.floor(Math.random() * c.length)]; return p; });
