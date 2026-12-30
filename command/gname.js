const f = require('../lib/cmd-factory');
module.exports = f.group('gname', 'group', 'set group name', async (ctx) => { const name = ctx.args.join(' '); if (!name) return '⚠️ usage: .gname <new name>'; try { await ctx.sock.groupUpdateSubject(ctx.jid, name); return '✅ name updated → ' + name; } catch (e) { return '⚠️ ' + e.message; } });
