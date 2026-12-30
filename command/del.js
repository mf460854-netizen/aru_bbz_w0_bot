const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "del",
  category: "admin",
  description: "delete a replied message",
  run: async (ctx) => {

  if (!perm.group(ctx)) return;
  if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
  const q = ctx.msg && ctx.msg.message && ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo;
  if (!q || !q.quotedMessage) return ctx.reply('💡 ' + sc('reply to a message to delete it'));
  try { await ctx.sock.sendMessage(ctx.jid, { delete: { remoteJid: ctx.jid, fromMe: false, id: q.stanzaId, participant: q.participant } }); }
  catch (_) { return ctx.reply('⚠️ ' + sc('could not delete')); }

  }
};
