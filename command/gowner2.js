const f = require('../lib/cmd-factory');
module.exports = f.group('gowner2', 'group', 'show group owner', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return g.owner ? '+' + String(g.owner).split('@')[0] : '—'; } catch (e) { return '⚠️ ' + e.message; } });
