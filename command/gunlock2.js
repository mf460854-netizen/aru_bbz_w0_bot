const f = require('../lib/cmd-factory');
module.exports = f.group('gunlock2', 'group', 'unlock group settings', async (ctx) => { try { await ctx.sock.groupSettingUpdate(ctx.jid, 'unlocked'); return '🔓 settings unlocked'; } catch (e) { return '⚠️ ' + e.message; } });
