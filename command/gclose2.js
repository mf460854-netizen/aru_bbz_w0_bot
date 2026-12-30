const f = require('../lib/cmd-factory');
module.exports = f.group('gclose2', 'group', 'close group (admins only)', async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'announcement'); return '🔒 group closed'; } catch (e) { return '⚠️ ' + e.message; } });
