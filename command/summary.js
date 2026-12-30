// .summary — reply to a long text (or send text after the command) and get a short summary / TL;DR
const theme = require('../lib/theme');
const { askAI } = require('../lib/ai');
const { contextInfo, unwrap } = require('../lib/message');

module.exports = {
  name: 'summary',
  alias: ['tldr', 'summarize', 'short'],
  category: 'ai',
  description: 'summarize a replied / given text',
  run: async (ctx) => {
    const q = (contextInfo(unwrap(ctx.msg.message)) || {}).quotedMessage;
    const m = q ? unwrap(q) : {};
    const text = ((m.conversation || (m.extendedTextMessage && m.extendedTextMessage.text) || '') || ctx.raw).trim();
    if (text.length < 40) return ctx.send({ text: theme.usageCard(`ʀᴇᴘʟʏ ᴛᴏ ᴀ ʟᴏɴɢ ᴍᴇssᴀɢᴇ ᴡɪᴛʜ ${ctx.prefix}sᴜᴍᴍᴀʀʏ`) });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '📝', key: ctx.msg.key } }).catch(() => {});
    const r = await askAI(`Summarize this in the same language, in 3-5 short bullet lines (use "•"):\n\n${text.slice(0, 6000)}`, { system: 'You write very short, clear summaries. No preface.' });
    if (!r.ok) return ctx.send({ text: theme.box('😵 ᴀɪ ʙᴜsʏ', ['ᴀʙᴀʀ ᴛʀʏ ᴋᴏʀᴏ, ᴀɪ ᴀᴋʜᴏɴ ᴅᴜᴍ ᴅɪᴄʜᴇ 😅']) });
    return ctx.send({ text: theme.box('📝 sᴜᴍᴍᴀʀʏ', r.text.split('\n')) });
  }
};
