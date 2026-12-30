const f = require('../lib/cmd-factory');
module.exports = f.group('gadminscount', 'group', 'count admins', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return '★ ' + (g.participants||[]).filter((p) => p.admin).length + ' admins'; } catch (e) { return '⚠️ ' + e.message; } });
