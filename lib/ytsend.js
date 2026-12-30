// Shared flow for .play / .song / .ytmp3 / .audio / .ytmp4 / .video
// input = song name OR youtube link -> search -> download (lib/youtube.js races many APIs) -> send
const yt = require('./youtube');
const theme = require('./theme');
const { sc } = require('./util');
const inflight = new Map();

const react = (ctx, e) => ctx.sock.sendMessage(ctx.jid, { react: { text: e, key: ctx.msg.key } }).catch(() => {});
const clean = (s) => String(s || 'youtube').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

const handle = async (ctx, kind) => {
  const q = (ctx.raw || '').trim();
  const cmd = ctx.matched || ctx.command;
  if (!q) {
    return ctx.send({ text: theme.usageCard(`${ctx.prefix}${cmd} ${kind === 'video' ? 'ᴠɪᴅᴇᴏ ɴᴀᴍᴇ / ʟɪɴᴋ' : 'sᴏɴɢ ɴᴀᴍᴇ / ʟɪɴᴋ'}`) });
  }
  await react(ctx, '🔎');
  let v;
  try { v = await yt.resolve(q); } catch (e) { console.error('[yt search]', e.message); }
  if (!v) {
    await react(ctx, '❌');
    return ctx.send({ text: theme.box('❌ ɴᴏᴛ ғᴏᴜɴᴅ', ['ʏᴏᴜᴛᴜʙᴇ ᴇ ᴋɪᴄʜᴜ ᴘᴀɪʟᴀᴍ ɴᴀ 😵', 'ɴᴀᴍ ᴛᴀ ᴀʙᴀʀ ᴄʜᴇᴄᴋ ᴋᴏʀ!']) });
  }
  await react(ctx, kind === 'video' ? '🎬' : '🎶');
  ctx.send({ text: theme.RAW + `_${kind === 'video' ? '🎬' : '🎶'} ${clean(v.title).slice(0, 60)} …_` }).catch(() => {});
  try {
    let got;
    const key = `${ctx.jid}|${kind}|${v.id || v.url}`;
    let job = inflight.get(key);
    if (!job) {
      job = (async () => {
        try { return await yt.download(v.url, kind); }
        catch (first) { await new Promise((r) => setTimeout(r, 2500)); return yt.download(v.url, kind); }
      })();
      inflight.set(key, job);
      job.finally(() => { if (inflight.get(key) === job) inflight.delete(key); }).catch(() => {});
    }
    got = await job;
    const title = clean(got.title || v.title);
    const card = {
      title: title || 'YouTube',
      body: `${v.author || 'YouTube'}${v.duration ? ' • ' + v.duration : ''}`,
      thumbnailUrl: v.thumb,
      sourceUrl: v.url,
      mediaType: 1,
      renderLargerThumbnail: true
    };
    if (kind === 'video') {
      await ctx.sock.sendMessage(ctx.jid, {
        video: got.buffer,
        mimetype: got.mime || 'video/mp4',
        fileName: `${title}.${got.ext || 'mp4'}`,
        caption: theme.box('🎬 ʏᴏᴜᴛᴜʙᴇ ᴠɪᴅᴇᴏ', [`ᴛɪᴛʟᴇ : ${title}`, v.duration ? `ᴅᴜʀᴀᴛɪᴏɴ : ${v.duration}` : '', '', 'ᴇɴᴊᴏʏ ᴋᴏʀ ʀᴇ! 🍿'].filter((x, i) => x !== '' || i === 2))
      }, { quoted: ctx.msg });
    } else {
      // how songs arrive (.songmode voice|audio|doc):
      //   voice = a forwarded-style VOICE MESSAGE: plays inline for everybody, works in every chat (default)
      //   audio = normal audio player   doc = a file
      const mode = String(require('./settings').get('songmode', 'voice')).toLowerCase();
      const info = theme.box('🎶 ' + sc('now playing'), [`🎵 ${title}`, `👤 ${v.author || 'YouTube'}`, v.duration ? `⏱ ${v.duration}` : '', '', `🔗 ${v.url}`].filter((x, i) => x !== '' || i === 3));
      let done = false;
      if (mode === 'voice') {
        try {
          const ff = require('./ffmpeg');
          const voice = await ff.convert({ type: 'audio', buffer: got.buffer }, 'ogg', (i, o) => ['-i', i, '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ar', '48000', '-ac', '1', '-application', 'voip', '-f', 'ogg', o]);
          if (v.thumb) await ctx.sock.sendMessage(ctx.jid, { image: { url: v.thumb }, caption: info }, { quoted: ctx.msg }).catch(() => ctx.send({ text: info }).catch(() => {}));
          else await ctx.send({ text: info }).catch(() => {});
          await ctx.sock.sendMessage(ctx.jid, { audio: voice, mimetype: 'audio/ogg; codecs=opus', ptt: true, contextInfo: { isForwarded: true, forwardingScore: 2 } }, { quoted: ctx.msg });
          done = true;
        } catch (e) { console.error('[song voice]', e.message); }
      }
      if (!done && mode !== 'doc') {
        try {
          await ctx.sock.sendMessage(ctx.jid, { audio: got.buffer, mimetype: got.mime || 'audio/mpeg', ptt: false, fileName: `${title}.${got.ext || 'mp3'}`, contextInfo: { externalAdReply: card } }, { quoted: ctx.msg });
          done = true;
        } catch (e) { console.error('[song audio]', e.message); }
      }
      if (!done) await ctx.sock.sendMessage(ctx.jid, { document: got.buffer, mimetype: got.mime || 'audio/mpeg', fileName: `${title}.${got.ext || 'mp3'}` }, { quoted: ctx.msg });
    }
    await react(ctx, '✅');
  } catch (e) {
    console.error(`[${ctx.command}]`, e.message);
    await react(ctx, '❌');
    return ctx.send({ text: theme.box('💥 ᴅᴏᴡɴʟᴏᴀᴅ ғᴀɪʟᴇᴅ', [`ᴛɪᴛʟᴇ : ${clean(v.title)}`, `ʀᴇᴀsᴏɴ : ${String(e.message || 'unknown').slice(0, 70)}`, '', 'sᴀʙ sᴇʀᴠᴇʀ ʙᴜsʏ ᴀᴄʜᴇ 😭', 'ᴋɪᴄʜᴜᴋʜᴏɴ ᴘᴏʀᴇ ᴀʙᴀʀ ᴄʜᴇsᴛᴀ ᴋᴏʀ!']) });
  }
};

module.exports = { handle };
