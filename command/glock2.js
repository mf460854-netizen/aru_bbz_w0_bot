const f = require('../lib/cmd-factory');
module.exports = f.group('glock2', 'group', 'lock group settings', async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'locked'); return '🔐 settings locked'; } catch (e) { return '⚠️ ' + e.message; } });
