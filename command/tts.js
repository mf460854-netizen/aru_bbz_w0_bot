// .tts <text> · .tts en <text> · .voice <text> — the bot speaks (voice note). Reply to a message to read it aloud.
const theme = require('../lib/theme');
const { speak } = require('../lib/voice');
const { contextInfo, unwrap } = require('../lib/message');

const LANGS = new Set(['bn', 'en', 'hi', 'ar', 'ur', 'es', 'fr', 'de', 'tr', 'id', 'ja', 'ko', 'ru', 'pt', 'it']);

module.exports = {
  name: 'tts',
  alias: ['voice', 'speak', 'say', 'texttospeech'],
  category: 'tools',
  description: 'text to speech (voice note)',
  run: async (ctx) => {
    let args = [...ctx.args];
    let forced;
    if (args.length > 1 && LANGS.has(String(args[0]).toLowerCase())) forced = args.shift().toLowerCase();
    let text = args.join(' ').trim();
    if (!text) {
      const q = (contextInfo(unwrap(ctx.msg.message)) || {}).quotedMessage;
      const m = q ? unwrap(q) : {};
      text = (m.conversation || (m.extendedTextMessage && m.extendedTextMessage.text) || '').trim();
    }
    if (!text) return ctx.send({ text: theme.usageCard(`${ctx.prefix}tts <ᴛᴇxᴛ>  ·  ${ctx.prefix}tts en <text>  ·  ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴍᴇssᴀɢᴇ`) });
    ctx.sock.sendPresenceUpdate('recording', ctx.jid).catch(() => {});
    try {
      const { buffer } = await speak(text, forced);
      // WhatsApp voice notes MUST be ogg/opus — an mp3 sent as ptt:true shows up but will not play.
      let voiceNote = buffer, mimetype = 'audio/ogg; codecs=opus';
      try {
        const ff = require('../lib/ffmpeg');
        voiceNote = await ff.convert({ type: 'audio', buffer }, 'ogg', (i, o) => ['-i', i, '-vn', '-c:a', 'libopus', '-b:a', '64k', '-ar', '48000', '-ac', '1', '-f', 'ogg', o]);
      } catch (e) {
        console.error('[tts ogg]', e.message);
        mimetype = 'audio/mpeg'; // ffmpeg missing -> fall back to a normal audio file (not a voice bubble)
        return await ctx.sock.sendMessage(ctx.jid, { audio: buffer, mimetype, ptt: false }, { quoted: ctx.msg });
      }
      await ctx.sock.sendMessage(ctx.jid, { audio: voiceNote, mimetype, ptt: true }, { quoted: ctx.msg });
    } catch (e) {
      console.error('[tts]', e.message);
      return ctx.send({ text: theme.box('💥 ᴛᴛs ғᴀɪʟᴇᴅ', [String(e.message).slice(0, 70), '', 'ᴋɪᴄʜᴜᴋʜᴏɴ ᴘᴏʀᴇ ᴀʙᴀʀ ᴛʀʏ ᴋᴏʀ 😅']) });
    } finally { ctx.sock.sendPresenceUpdate('paused', ctx.jid).catch(() => {}); }
  }
};
