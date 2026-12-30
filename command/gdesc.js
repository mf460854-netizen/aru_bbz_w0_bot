const f = require('../lib/cmd-factory');
module.exports = f.group('gdesc', 'group', 'set group description', async (ctx) => { const desc = ctx.args.join(' '); if (!desc) return '⚠️ usage: .gdesc <new description>'; try { await ctx.sock.groupUpdateDescription(ctx.jid, desc); return '✅ description updated'; } catch (e) { return '⚠️ ' + e.message; } });
