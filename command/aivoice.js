// auto-added: .aivoice — ask the AI and get the answer as a voice note  .aivoice <question>
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

module.exports = {
  name: 'aivoice',
  alias: ['voiceai','askvoice'],
  category: 'ai',
  description: 'ask the AI and get the answer as a voice note  .aivoice <question>',
  run: async (ctx) => {
    try {
  const q = ctx.raw.trim(); if (!q) return ctx.reply(theme.usageCard(ctx.prefix + 'aivoice <question>'));
  const { askAI } = require('../lib/ai'); const { speak } = require('../lib/voice'); const ff = require('../lib/ffmpeg');
  ctx.sock.sendPresenceUpdate('recording', ctx.jid).catch(() => {});
  const answer = await askAI(q, { system: 'Answer in the SAME language as the user. Maximum 3 short spoken sentences, no emojis, no markdown.', maxTokens: 220 });
  const text = (typeof answer === 'string' ? answer : (answer && (answer.text || answer.reply)) || '').trim();
  if (!text) return ctx.reply('❌ ' + sc('the AI did not answer, try again'));
  const { buffer } = await speak(text);
  let voice = buffer, mimetype = 'audio/ogg; codecs=opus', ptt = true;
  try { voice = await ff.convert({ type: 'audio', buffer }, 'ogg', (i, o) => ['-i', i, '-vn', '-c:a', 'libopus', '-b:a', '64k', '-ar', '48000', '-ac', '1', '-f', 'ogg', o]); } catch (_) { mimetype = 'audio/mpeg'; ptt = false; }
  await ctx.sock.sendMessage(ctx.jid, { audio: voice, mimetype, ptt }, { quoted: ctx.msg });
  return ctx.send({ text: '🗣️ ' + text.slice(0, 600) });
    } catch (e) {
      console.error('[aivoice]', e.message);
      return ctx.reply('❌ ' + sc('something went wrong') + ': ' + String(e.message).slice(0, 80));
    }
  }
};
