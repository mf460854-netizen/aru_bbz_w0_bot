const f = require('../lib/cmd-factory');
module.exports = f.group('gmembercount', 'group', 'count members', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return '👥 ' + (g.participants||[]).length + ' members'; } catch (e) { return '⚠️ ' + e.message; } });
