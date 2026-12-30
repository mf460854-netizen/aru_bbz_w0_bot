const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "statusreply",
  category: "status",
  description: "reply to a status author",
  run: async (ctx) => {

  const text = (ctx.raw || '').trim();
  const q = ctx.msg && ctx.msg.message && ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo;
  if (!q || !q.quotedMessage) return ctx.reply('💡 ' + sc('reply to a status and add your text'));
  if (!text) return ctx.reply('💡 .statusreply <' + sc('your text') + '>');
  const author = q.participant || (ctx.msg.key.participant || ctx.jid);
  try { await ctx.sock.sendMessage(author, { text, quoted: { key: { remoteJid: ctx.jid, fromMe: false, id: q.stanzaId, participant: q.participant }, message: q.quotedMessage } }); return ctx.reply('✅ ' + sc('reply sent')); }
  catch (_) { return ctx.reply('⚠️ ' + sc('could not send reply')); }

  }
};
