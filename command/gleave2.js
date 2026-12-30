const f = require('../lib/cmd-factory');
module.exports = f.group('gleave2', 'group', 'leave the group', async (ctx) => { try { await ctx.sock.groupLeave(ctx.jid); return '🚪 left'; } catch (e) { return '⚠️ ' + e.message; } });
