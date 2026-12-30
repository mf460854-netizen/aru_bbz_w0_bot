// Nexoracle downloader engine — one module, many aliases (keyless shared key).
// .tt <url> / .ig <url> / .ytmp3 <url> / .ytmp4 <url> / .capcut / .threads / .mediafire / .apk <name> / .pinterest <q>
// Endpoint: https://api.nexoracle.com/{downloader|search}/{type}?apikey=free_key@maher_apis&{url|q}=
const { tr, react, sendImage, sendAudio, sendVideo, sendDoc } = require('../lib/shadow-util');
const KEY = 'free_key@maher_apis';
const pick = (obj, ...keys) => { for (const k of keys) { if (obj && obj[k]) return obj[k]; } return null; };

// type = nexoracle endpoint; kind = how to send; q = search-by-name (else url)
const DL = {
  capcut: { type: 'capcut', kind: 'video' }, capcutdl: { type: 'capcut', kind: 'video' },
  threads: { type: 'threads', kind: 'media' }, threadsdl: { type: 'threads', kind: 'media' },
  mediafire: { type: 'mediafire', kind: 'doc' },
  apk: { type: 'apk', kind: 'doc', q: true }, apkdl: { type: 'apk', kind: 'doc', q: true },
  pinterest: { type: 'pinterest-image', kind: 'image', q: true, search: true }, pin: { type: 'pinterest-image', kind: 'image', q: true, search: true }
};

module.exports = {
  name: 'ttdl',
  alias: Object.keys(DL).filter((k) => k !== 'ttdl'),
  category: 'downloader',
  description: 'social/file downloader (nexoracle keyless)',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    const st = DL[key];
    if (!st) return ctx.reply('⚠️ ' + tr(ctx, 'unknown downloader'));
    const arg = (ctx.raw || '').trim();
    if (!arg) return ctx.reply('⬇️ ' + tr(ctx, 'provide') + ' ' + (st.q ? tr(ctx, 'a name') : tr(ctx, 'a url')) + '\n♡ ' + ctx.prefix + key + ' <' + (st.q ? 'name' : 'url') + '>');
    if (!st.q && !/^https?:\/\//i.test(arg)) return ctx.reply('⚠️ ' + tr(ctx, 'provide a valid url'));
    await react(ctx, '⏳');
    const base = st.search ? 'search' : 'downloader';
    const url = 'https://api.nexoracle.com/' + base + '/' + st.type + '?apikey=' + KEY + '&' + (st.q ? 'q' : 'url') + '=' + encodeURIComponent(arg);
    try {
      const r = await fetch(url);
      const d = await r.json();
      if (!d || d.status === false) throw new Error((d && d.message) || 'api error');
      const res = d.result;
      if (st.kind === 'audio') {
        const dl = pick(res, 'download', 'url', 'link') || (Array.isArray(res) && res[0] && pick(res[0], 'download', 'url'));
        if (!dl) throw new Error('no download');
        await sendAudio(ctx, dl, pick(res, 'title') || 'audio', pick(res, 'thumbnail'));
      } else if (st.kind === 'video') {
        const dl = pick(res, 'download', 'url', 'link') || (Array.isArray(res) && res[0] && pick(res[0], 'download', 'url'));
        if (!dl) throw new Error('no download');
        await sendVideo(ctx, dl, pick(res, 'title') || 'video');
      } else if (st.kind === 'doc') {
        const dl = pick(res, 'download', 'url', 'link');
        if (!dl) throw new Error('no download');
        await sendDoc(ctx, dl, pick(res, 'title') || (st.q ? arg + '.apk' : 'file'), pick(res, 'mime') || 'application/vnd.android.package-archive');
      } else if (st.kind === 'image') {
        const img = Array.isArray(res) ? (pick(res[0], 'image', 'url', 'download') || res[0]) : pick(res, 'image', 'url', 'download');
        if (!img) throw new Error('no image');
        await sendImage(ctx, img, '📌 ' + arg);
      } else if (st.kind === 'media') {
        const arr = Array.isArray(res) ? res : (res && res.media ? res.media : [res]);
        let sent = 0;
        for (const m of arr.slice(0, 6)) {
          const u = pick(m, 'download', 'url', 'image', 'video');
          if (!u) continue;
          if (/image|jpg|png|webp/i.test(u)) await sendImage(ctx, u).catch(() => {});
          else await sendVideo(ctx, u).catch(() => {});
          sent++;
        }
        if (!sent) throw new Error('no media');
      }
      await react(ctx, '✅');
    } catch (e) { console.error('[' + key + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'download failed') + ': ' + e.message); }
  }
};
