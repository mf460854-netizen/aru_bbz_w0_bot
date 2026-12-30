// Special Shadow-ported commands — spotify / tovn / qc / tourl / jail / gun.
// Spotify: fabdl 2-step (keyless). tovn: reply audio → voice note. qc: quote-card sticker.
// tourl: reply media → telegra.ph URL. jail/gun: avatar effect (some-random-api keyless).
const axios = require('axios');
const FormData = require('form-data');
const { tr, react, sendImage } = require('../lib/shadow-util');
const enc = encodeURIComponent;

// reconstruct the replied message so baileys can download it
const quoted = (ctx) => {
  const ci = ctx.msg && ctx.msg.message && (ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo);
  if (!ci || !ci.quotedMessage) return null;
  return { key: { remoteJid: ctx.jid, id: ci.stanzaId, fromMe: false, participant: ci.participant }, message: ci.quotedMessage };
};
const ppOf = async (ctx, jid) => { try { return await ctx.sock.profilePictureUrl(jid || ctx.sender, 'image'); } catch (_) { return 'https://i.ibb.co/0jQ7qLh/pfp.png'; } };

const H = {
  spotify: async (ctx, a) => {
    if (!a || !/spotify\.com\/track|open\.spotify/i.test(a)) return ctx.reply('🎵 ' + tr(ctx, 'provide a spotify track url'));
    const g = await axios.get('https://api.fabdl.com/spotify/get', { params: { url: a }, timeout: 20000 });
    const r1 = g.data && g.data.result; if (!r1) throw new Error('fetch failed');
    const c = await axios.get('https://api.fabdl.com/spotify/mp3-convert-task/' + r1.gid + '/' + r1.id, { timeout: 20000 });
    if (!c.data || !c.data.result || !c.data.result.download_url) throw new Error('convert failed');
    await ctx.sock.sendMessage(ctx.jid, { audio: { url: 'https://api.fabdl.com' + c.data.result.download_url }, mimetype: 'audio/mpeg', fileName: (r1.title || 'spotify') + '.mp3', contextInfo: { externalAdReply: { title: r1.title || 'Spotify', body: r1.artists || 'Spotify', mediaType: 1, sourceUrl: a } } }, { quoted: ctx.msg });
  },
  tovn: async (ctx) => {
    const q = quoted(ctx); if (!q) return ctx.reply('🎤 ' + tr(ctx, 'reply to an audio/video'));
    const buf = await ctx.sock.downloadMediaMessage(q); if (!buf) throw new Error('download failed');
    await ctx.sock.sendMessage(ctx.jid, { audio: buf, ptt: true, mimetype: 'audio/mpeg' }, { quoted: ctx.msg });
  },
  qc: async (ctx, a) => {
    const t = a || (quoted(ctx) && 'ok'); if (!t) return ctx.reply('💬 ' + tr(ctx, 'usage') + ': .qc <text>');
    const name = (ctx.senderName || 'user'); const photo = await ppOf(ctx);
    const url = 'https://www.laurine.site/api/generator/qc?text=' + enc(t.slice(0, 200)) + '&name=' + enc(name) + '&photo=' + enc(photo);
    const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 });
    await ctx.sock.sendMessage(ctx.jid, { sticker: r.data }, { quoted: ctx.msg });
  },
  tourl: async (ctx) => {
    const q = quoted(ctx); if (!q) return ctx.reply('🔗 ' + tr(ctx, 'reply to media'));
    const buf = await ctx.sock.downloadMediaMessage(q); if (!buf) throw new Error('download failed');
    const form = new FormData(); form.append('file', buf, { filename: 'up.jpg', contentType: 'image/jpeg' });
    const r = await axios.post('https://telegra.ph/upload', form, { headers: form.getHeaders(), timeout: 30000 });
    const d = r.data; if (!Array.isArray(d) || !d[0] || !d[0].src) throw new Error('upload failed');
    return ctx.reply('🔗 https://telegra.ph' + d[0].src);
  },
  jail: async (ctx) => { const pp = await ppOf(ctx); await sendImage(ctx, 'https://some-random-api.com/canvas/jail?avatar=' + enc(pp), '🚔'); },
  gun: async (ctx) => { const pp = await ppOf(ctx); await sendImage(ctx, 'https://some-random-api.com/canvas/gun?avatar=' + enc(pp), '🔫'); }
};

const NAMES = Object.keys(H);
module.exports = {
  name: 'spotify',
  alias: ['spotifydl', 'tovn', 'qc', 'tourl', 'telegraph', 'jail', 'gun'],
  category: 'tools',
  description: 'spotify / tovn / qc / tourl / jail / gun',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    const fn = H[key]; if (!fn) return ctx.reply('⚠️ ' + tr(ctx, 'unknown'));
    await react(ctx, '⏳');
    try { await fn(ctx, (ctx.raw || '').trim()); await react(ctx, '✅'); }
    catch (e) { console.error('[' + key + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'failed') + ': ' + e.message); }
  }
};
