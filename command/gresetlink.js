const f = require('../lib/cmd-factory');
module.exports = f.group('gresetlink', 'group', 'reset invite link', async (ctx) => { try { await ctx.sock.groupRevokeInvite(ctx.jid); const c = await ctx.sock.groupInviteCode(ctx.jid); return '♻️ new link → https://chat.whatsapp.com/' + c; } catch (e) { return '⚠️ ' + e.message; } });
