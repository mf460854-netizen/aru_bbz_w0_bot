const f = require('../lib/cmd-factory');
module.exports = f.group('gsubject', 'group', 'show group subject', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return g.subject || '—'; } catch (e) { return '⚠️ ' + e.message; } });
