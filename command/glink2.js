const f = require('../lib/cmd-factory');
module.exports = f.group('glink2', 'group', 'show invite link', async (ctx) => { try { const c = await ctx.sock.groupInviteCode(ctx.jid); return c ? 'https://chat.whatsapp.com/' + c : '—'; } catch (e) { return '⚠️ ' + e.message; } });
