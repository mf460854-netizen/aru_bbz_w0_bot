// .ai / .gpt / .gemini / .claude / .deepseek <question>  — ask anything (also: reply to a message with .ai to ask about it)
const theme = require('../lib/theme');
const { askAI } = require('../lib/ai');
const { contextInfo, unwrap } = require('../lib/message');
const { num } = require('../lib/util');

const SYSTEM = 'You are a smart, friendly WhatsApp assistant. Answer in the SAME language the user writes (Bengali, Banglish, English, Hindi...). ' +
  'Be accurate and concise (max ~8 short lines unless asked for more). No markdown headings. Use a few emojis.';

const quotedText = (msg) => {
  const q = (contextInfo(unwrap(msg.message)) || {}).quotedMessage;
  if (!q) return '';
  const m = unwrap(q);
  return (m.conversation || (m.extendedTextMessage && m.extendedTextMessage.text) || (m.imageMessage && m.imageMessage.caption) || '').trim();
};

module.exports = {
  name: 'ai',
  alias: ['gpt', 'chatgpt', 'gemini', 'claude', 'deepseek', 'ask', 'bard'],
  category: 'ai',
  description: 'ask the AI anything',
  run: async (ctx) => {
    const quoted = quotedText(ctx.msg);
    const q = (ctx.raw || '').trim();
    if (!q && !quoted) return ctx.send({ text: theme.usageCard(`${ctx.prefix}${ctx.matched || 'ai'} <ᴘʀᴏsʜɴᴏ>  (ᴏʀ ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴍᴇssᴀɢᴇ)`) });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '🤖', key: ctx.msg.key } }).catch(() => {});
    ctx.sock.sendPresenceUpdate('composing', ctx.jid).catch(() => {});
    const prompt = quoted ? `Message:\n"""${quoted.slice(0, 1500)}"""\n\nRequest: ${q || 'Explain / answer this message.'}` : q.slice(0, 1500);
    const r = await askAI(prompt, { system: SYSTEM });
    if (!r.ok) return ctx.send({ text: theme.box('😵 ᴀɪ ʙᴜsʏ', ['ᴀɪ sᴇʀᴠᴇʀ ᴀᴋʜᴏɴ sᴀᴀʀᴀ ᴅɪᴄʜᴇ ɴᴀ', 'ᴏᴡɴᴇʀ ᴋᴇ ʙᴏʟᴏ `GEMINI_API_KEY` ᴅɪᴛᴇ 😅']) });
    ctx.sock.sendMessage(ctx.jid, { react: { text: '✅', key: ctx.msg.key } }).catch(() => {});
    return ctx.send({ text: theme.box('🤖 ᴀɪ', [`ᴜsᴇʀ : @${num(ctx.sender)}`, '', ...r.text.split('\n')]), mentions: [ctx.sender] });
  }
};
