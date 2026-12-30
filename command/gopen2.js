const f = require('../lib/cmd-factory');
module.exports = f.group('gopen2', 'group', 'open group (all can send)', async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'not_announcement'); return '🔓 group opened'; } catch (e) { return '⚠️ ' + e.message; } });
