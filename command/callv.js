// .callv — send a custom audio/video call clip to the current chat or a target JID
const fs = require('fs');
const callv = require('../lib/callv');
const media = require('../lib/media');
const ff = require('../lib/ffmpeg');
const theme = require('../lib/theme');
const { num } = require('../lib/util');

const targetJid = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  if (/@g\.us$/.test(text) || /@(s\.whatsapp\.net|lid)$/.test(text)) return text;
  const digits = text.replace(/\D/g, '');
  return digits.length >= 7 ? `${digits}@s.whatsapp.net` : '';
};
const usage = (p) => theme.usageCard([
  `${p}callv a` + ' — replied audio/video to current chat',
  `${p}callv v` + ' — replied video to current chat',
  `${p}callv a <number|groupjid>` + ' — send audio call to target',
  `${p}callv v <number|groupjid>` + ' — send video call to target',
  `${p}callv a link` + ' / ' + `${p}callv v link` + ' — create a WhatsApp call link when supported',
  `${p}callv set` + ' — reply to a video to save it',
  `${p}callv reset` + ' — remove your saved video'
].join('\n'));

module.exports = {
  name: 'callv',
  alias: ['vcall', 'videocall', 'video-call'],
  category: 'media',
  description: 'send replied audio/video as a call to a chat, number, or group JID',
  run: async (ctx) => {
    const p = ctx.prefix || '.';
    const rawArgs = (ctx.args || []).map((x) => String(x).trim());
    const modeIndex = rawArgs.findIndex((x) => ['a', 'v', 'set', 'reset'].includes(x.toLowerCase()));
    const mode = modeIndex >= 0 ? rawArgs[modeIndex].toLowerCase() : '';
    const sender = num(ctx.sender);
    const targetArg = rawArgs.find((x, i) => i !== modeIndex && targetJid(x));
    const target = targetJid(targetArg) || ctx.jid;
    try {
      if (mode === 'reset') {
        if (!callv.clear(sender)) return ctx.reply('ℹ️ no saved callv video found');
        return ctx.reply('✅ your custom callv video was removed');
      }

      // On DexBaileys builds with call-link support, callv a/v can create a
      // real WhatsApp voice/video call invite without opening a second socket.
      // The existing replied-media flow remains the fallback for older builds.
      if ((mode === 'a' || mode === 'v') && String(rawArgs[modeIndex + 1] || '').toLowerCase() === 'link') {
        const link = await callv.callLink(ctx.sock, mode === 'v' ? 'video' : 'audio');
        if (!link) return ctx.reply('ℹ️ এই Baileys build-এ WhatsApp call-link support নেই');
        await ctx.sock.sendMessage(target, { text: `📞 ${mode === 'v' ? 'Video' : 'Voice'} call link\n${link}` }, { quoted: ctx.jid === target ? ctx.msg : undefined });
        return;
      }

      let file = await media.fromMessage(ctx.msg.message);
      if (!file || !['audio', 'video'].includes(file.type)) file = await media.downloadQuoted(ctx.sock, ctx.msg);
      if (mode === 'set') {
        if (!file || file.type !== 'video') return ctx.reply(usage(p));
        if (file.buffer.length > 40 * 1024 * 1024) return ctx.reply('⚠️ video is too large (maximum 40 MB)');
        callv.save(sender, file.buffer);
        return ctx.reply('✅ custom callv video saved\nUse ' + p + 'callv v to send it.');
      }
      if (!['a', 'v'].includes(mode)) return ctx.reply(usage(p));

      // A saved video can provide the default source when no media is replied to.
      if (!file && mode === 'v') {
        const saved = callv.get(sender);
        if (saved) file = { buffer: fs.readFileSync(saved), type: 'video', mimetype: 'video/mp4' };
      }
      if (!file) return ctx.reply(usage(p));
      if (file.buffer.length > 40 * 1024 * 1024) return ctx.reply('⚠️ media is too large (maximum 40 MB)');
      if (mode === 'v' && file.type !== 'video') return ctx.reply('⚠️ reply to a video for callv v');

      if (mode === 'v') {
        await ctx.sock.sendMessage(target, {
          video: file.buffer,
          mimetype: file.mimetype || 'video/mp4',
          caption: '📹 Incoming video call\n🎥 Custom callv video'
        }, { quoted: ctx.jid === target ? ctx.msg : undefined });
        return;
      }

      let audio = file.buffer;
      let mimetype = file.mimetype || 'audio/ogg; codecs=opus';
      let ptt = Boolean(file.ptt);
      if (file.type === 'video') {
        audio = await ff.convert(file, 'ogg', (input, output) => [
          '-i', input, '-vn', '-c:a', 'libopus', '-b:a', '64k', '-ar', '48000', '-ac', '1', output
        ]);
        mimetype = 'audio/ogg; codecs=opus';
        ptt = true;
      }
      await ctx.sock.sendMessage(target, {
        audio,
        mimetype,
        ptt,
        fileName: 'callv-audio.ogg'
      }, { quoted: ctx.jid === target ? ctx.msg : undefined });
    } catch (e) {
      console.error('[callv]', e.message);
      return ctx.reply('❌ callv failed: ' + String(e.message).slice(0, 120));
    }
  }
};
