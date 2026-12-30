const f = require('../lib/cmd-factory');
module.exports = f.group('gmeta', 'group', 'show group metadata', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return '👥 ' + (g.subject||'-') + '\n members: ' + (g.participants||[]).length + '\n created: ' + new Date((g.creation||0)*1000).toDateString(); } catch (e) { return '⚠️ ' + e.message; } });
