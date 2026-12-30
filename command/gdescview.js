const f = require('../lib/cmd-factory');
module.exports = f.group('gdescview', 'group', 'show group description', async (ctx) => { try { const g = await ctx.sock.groupMetadata(ctx.jid); return g.desc || '(no description)'; } catch (e) { return '⚠️ ' + e.message; } });
