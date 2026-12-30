const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "statusreact",
  category: "status",
  description: "react to a replied message",
  run: async (ctx) => {

  const emoji = (ctx.args[0] || '👍').trim();
  const q = ctx.msg && ctx.msg.message && ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo;
  if (!q || !q.quotedMessage) return ctx.reply('💡 ' + sc('reply to a message to react'));
  try { await ctx.sock.sendMessage(ctx.jid, { react: { text: emoji, key: { remoteJid: ctx.jid, fromMe: false, id: q.stanzaId, participant: q.participant } } }); }
  catch (_) { return ctx.reply('⚠️ ' + sc('could not react')); }

  }
};
