const f = require('../lib/cmd-factory');
module.exports = f.group('gpp', 'group', 'view group profile picture url', async (ctx) => { try { const url = await ctx.sock.profilePictureUrl(ctx.jid, 'image'); return url || '—'; } catch (e) { return '⚠️ ' + e.message; } });
