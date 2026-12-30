const f = require('../lib/cmd-factory');
module.exports = f.group('grevoke2', 'group', 'revoke invite link', async (ctx) => { try { await ctx.sock.groupRevokeInvite(ctx.jid); return '♻️ invite revoked'; } catch (e) { return '⚠️ ' + e.message; } });
