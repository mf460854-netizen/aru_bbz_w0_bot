const f = require('../lib/cmd-factory');
module.exports = f.group('gadminlist', 'group', 'list admins', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); const a = (g.participants||[]).filter((p) => p.admin); return '★ Admins (' + a.length + '):\n' + a.map((p) => '+880' + String(p.id).split('@')[0]).join('\n'); } catch (e) { return '⚠️ ' + e.message; } });
