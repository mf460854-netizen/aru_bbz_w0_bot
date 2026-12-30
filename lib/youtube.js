// YouTube engine — search + download (audio / video) that keeps working when one API dies.
//
//  • every API in the list is asked AT THE SAME TIME, the first one that returns a REAL file wins
//  • a failing API is skipped for a while (1 → 2 → 4 … max 30 min) and comes back by itself
//  • slow pure-JS fallbacks (@distube/ytdl-core, youtubei.js) only run if all APIs fail
//  • add your own endpoints WITHOUT touching code:
//      .env    YT_AUDIO_APIS="https://x.com/mp3?url={url},https://y.com/a?link={url}"
//              YT_VIDEO_APIS="https://x.com/mp4?url={url}"
//      file    data/yt_apis.txt  — one API per line ({url} = video link), start with  video:  for video APIs
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const yts = require('yt-search');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const AUDIO_MAX = 60 * 1024 * 1024;
const VIDEO_MAX = 90 * 1024 * 1024;

/* ---------- url helpers ---------- */
const extractId = (input = '') => {
  const m = String(input).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([a-zA-Z0-9_-]{11})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{11}$/.test(String(input).trim()) ? String(input).trim() : null;
};
const isYtUrl = (s) => Boolean(extractId(s)) && /youtu/i.test(String(s));
const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;

/* ---------- search ---------- */
const search = async (query, limit = 5) => {
  const r = await yts(String(query));
  const list = (r && r.videos) || [];
  return list.slice(0, limit);
};

// text OR link -> { id, url, title, thumb, author, duration }
const resolve = async (input) => {
  const text = String(input || '').trim();
  const id = extractId(text);
  if (id) {
    try {
      const v = await yts({ videoId: id });
      if (v) return { id, url: watchUrl(id), title: v.title, thumb: v.thumbnail || v.image, author: v.author && v.author.name, duration: v.timestamp || v.duration?.timestamp || '' };
    } catch (_) { /* metadata is optional */ }
    return { id, url: watchUrl(id), title: '', thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, author: '', duration: '' };
  }
  const [v] = await search(text, 1);
  if (!v) return null;
  return { id: v.videoId, url: v.url, title: v.title, thumb: v.thumbnail, author: v.author && v.author.name, duration: v.timestamp };
};

/* ---------- API lists ---------- */
const AUDIO_APIS = [
  (u) => `https://api.vreden.my.id/api/v1/download/youtube/audio?url=${u}&quality=128`,
  (u) => `https://api.giftedtech.co.ke/api/download/yta?apikey=gifted&url=${u}`,
  (u) => `https://apis.davidcyriltech.my.id/download/ytmp3?url=${u}`,
  (u) => `https://api.siputzx.my.id/api/d/youtubedl?url=${u}&type=mp3`,
  (u) => `https://api.nekolabs.web.id/downloader/youtube/v1?url=${u}&format=mp3`,
  (u) => `https://api.zenzxz.my.id/api/downloader/ytmp3v2?url=${u}`,
  (u) => `https://api.siputzx.my.id/api/d/ytmp3?url=${u}`,
  (u) => `https://apis.davidcyriltech.my.id/youtube/mp3?url=${u}`,
  (u) => `https://api.giftedtech.co.ke/api/download/ytmp3?apikey=gifted&url=${u}`,
  (u) => `https://api.vreden.my.id/api/ytmp3?url=${u}`,
  (u) => `https://api.agatz.xyz/api/ytmp3?url=${u}`,
  (u) => `https://api.ryzumi.vip/api/downloader/ytmp3?url=${u}`,
  (u) => `https://api.nekorinn.my.id/downloader/youtube?url=${u}&format=mp3`,
  (u) => `https://api.zenzxz.my.id/api/downloader/ytmp3?url=${u}`,
  (u) => `https://api.fasturl.link/downloader/ytmp3?url=${u}`,
  (u) => `https://api.elrayyxml.web.id/api/downloader/ytmp3?url=${u}`,
  (u) => `https://api.siputzx.my.id/api/dl/youtube/mp3?url=${u}`,
  (u) => `https://api.nekolabs.web.id/downloader/youtube/v1?url=${u}&format=mp3`,
  (u) => `https://api.ootaizumi.web.id/downloader/youtube?url=${u}&format=mp3`,
  (u) => `https://api.yupra.my.id/api/downloader/ytmp3?url=${u}`,
  (u) => `https://api-faa.my.id/faa/ytmp3?url=${u}`,
  (u) => `https://www.dark-yasiya-api.site/download/ytmp3?url=${u}`,
  (u) => `https://api.nexoracle.com/downloader/ytmp3?apikey=free_key@maher_apis&url=${u}`,
  (u) => `https://api.skyzopedia.web.id/download/ytdl-mp3?apikey=skyy&url=${u}`
];
const VIDEO_APIS = [
  (u) => `https://api.vreden.my.id/api/v1/download/youtube/video?url=${u}&quality=360`,
  (u) => `https://api.giftedtech.co.ke/api/download/ytv?apikey=gifted&url=${u}`,
  (u) => `https://apis.davidcyriltech.my.id/download/ytmp4?url=${u}`,
  (u) => `https://api.nekolabs.web.id/downloader/youtube/v1?url=${u}&format=360`,
  (u) => `https://api.siputzx.my.id/api/d/ytmp4?url=${u}`,
  (u) => `https://apis.davidcyriltech.my.id/youtube/mp4?url=${u}`,
  (u) => `https://api.giftedtech.co.ke/api/download/ytmp4?apikey=gifted&url=${u}`,
  (u) => `https://api.vreden.my.id/api/ytmp4?url=${u}`,
  (u) => `https://api.agatz.xyz/api/ytmp4?url=${u}`,
  (u) => `https://api.ryzumi.vip/api/downloader/ytmp4?url=${u}`,
  (u) => `https://api.zenzxz.my.id/api/downloader/ytmp4?url=${u}`,
  (u) => `https://api.fasturl.link/downloader/ytmp4?url=${u}`,
  (u) => `https://api.elrayyxml.web.id/api/downloader/ytmp4?url=${u}`,
  (u) => `https://api.siputzx.my.id/api/dl/youtube/mp4?url=${u}`,
  (u) => `https://api.nekorinn.my.id/downloader/youtube?url=${u}&format=360`,
  (u) => `https://api.ootaizumi.web.id/downloader/youtube?url=${u}&format=360`,
  (u) => `https://api.yupra.my.id/api/downloader/ytmp4?url=${u}`,
  (u) => `https://api-faa.my.id/faa/ytmp4?url=${u}`,
  (u) => `https://www.dark-yasiya-api.site/download/ytmp4?url=${u}`,
  (u) => `https://api.nexoracle.com/downloader/ytmp4?apikey=free_key@maher_apis&url=${u}`,
  (u) => `https://api.skyzopedia.web.id/download/ytdl-mp4?apikey=skyy&url=${u}`
];

const template = (tpl) => (u) => (tpl.includes('{url}') ? tpl.replace('{url}', u) : tpl + u);
const userApis = (kind) => {
  const out = [];
  const env = process.env[kind === 'video' ? 'YT_VIDEO_APIS' : 'YT_AUDIO_APIS'] || '';
  for (const t of env.split(',').map((x) => x.trim()).filter(Boolean)) if (/^https?:\/\//i.test(t)) out.push(template(t));
  try {
    const file = path.join(__dirname, '..', 'data', 'yt_apis.txt');
    for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const isVideo = /^video:/i.test(line);
      if ((kind === 'video') !== isVideo) continue;
      const t = line.replace(/^video:/i, '').trim();
      if (/^https?:\/\//i.test(t)) out.push(template(t));
    }
  } catch (_) { /* file is optional */ }
  return out;
};

/* ---------- health tracker ---------- */
const HEALTH = new Map();
const healthy = (name) => { const h = HEALTH.get(name); return !h || Date.now() >= h.until; };
const mark = (name, ok) => {
  if (ok) return HEALTH.delete(name);
  const fails = ((HEALTH.get(name) || {}).fails || 0) + 1;
  HEALTH.set(name, { fails, until: Date.now() + Math.min(30 * 60000, 60000 * 2 ** (fails - 1)) });
};
const nameOf = (build) => { try { const u = new URL(build('x')); return u.host + u.pathname; } catch (_) { return String(build).slice(0, 60); } };

/* ---------- response parsing ---------- */
const IMG = /\.(jpe?g|png|webp|gif)(\?|$)/i;
const collectLinks = (node, out = [], depth = 0, key = '') => {
  if (!node || depth > 6) return out;
  if (typeof node === 'string') {
    if (/^https?:\/\//i.test(node) && !IMG.test(node) && !/thumb|cover|poster|image/i.test(key)) out.push(node);
    return out;
  }
  if (Array.isArray(node)) { node.forEach((x) => collectLinks(x, out, depth + 1, key)); return out; }
  if (typeof node === 'object') {
    const first = ['download_url', 'downloadUrl', 'dl', 'download', 'dlink', 'link', 'url', 'audio', 'video', 'mp3', 'mp4'];
    for (const k of first) if (k in node) collectLinks(node[k], out, depth + 1, k);
    for (const [k, v] of Object.entries(node)) if (!first.includes(k)) collectLinks(v, out, depth + 1, k);
  }
  return out;
};

const looksLikeMedia = (buf, min) => {
  if (!buf || buf.length < min) return false;
  const head = buf.subarray(0, 32).toString('latin1');
  return !(/^\s*[<{]/.test(head) || /^<!doctype|^<html/i.test(head));
};

const fetchBuffer = async (url, max, min) => {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 120000,
    maxContentLength: max,
    maxBodyLength: max,
    maxRedirects: 6,
    headers: { 'User-Agent': UA, Accept: '*/*' }
  });
  const buf = Buffer.from(res.data);
  if (!looksLikeMedia(buf, min)) throw new Error('not a media file');
  return buf;
};

const titleOf = (data) => {
  const r = (data && (data.result || data.data)) || data || {};
  return (typeof r === 'object' && (r.title || r.name || (r.metadata && r.metadata.title))) || '';
};

const fromApi = async (build, videoUrl, kind) => {
  const min = kind === 'video' ? 50000 : 20000;
  const max = kind === 'video' ? VIDEO_MAX : AUDIO_MAX;
  const { data } = await axios.get(build(encodeURIComponent(videoUrl)), { timeout: 40000, headers: { 'User-Agent': UA } });
  if (data && (data.status === false || data.success === false)) throw new Error((data && (data.message || data.error)) || 'api error');
  const links = collectLinks((data && (data.result || data.data)) || data).slice(0, 4);
  if (!links.length) throw new Error('no link in response');
  let last;
  for (const link of links) {
    try { return { buffer: await fetchBuffer(link, max, min), title: titleOf(data) }; } catch (e) { last = e; }
  }
  throw last || new Error('download failed');
};

/* ---------- pure-JS fallbacks (optional packages, skipped silently when missing) ---------- */
const chunksOf = async (stream) => { const chunks = []; for await (const c of stream) chunks.push(Buffer.from(c)); return Buffer.concat(chunks); };

const viaYtdlCore = async (videoUrl, kind) => {
  let mod;
  try { mod = require('@distube/ytdl-core'); } catch (_) { const e = new Error('ytdl-core not installed'); e.skip = true; throw e; }
  const ytdl = mod.default || mod;
  const info = await ytdl.getInfo(videoUrl);
  const opts = kind === 'video'
    ? { filter: (f) => f.hasVideo && f.hasAudio && f.container === 'mp4', quality: 'highest' }
    : { filter: (f) => f.hasAudio && !f.hasVideo && f.container === 'mp4', quality: 'highestaudio' };
  const buffer = await chunksOf(ytdl.downloadFromInfo(info, { ...opts, highWaterMark: 1 << 25 }));
  if (!looksLikeMedia(buffer, 20000)) throw new Error('ytdl-core: empty');
  return { buffer, title: info.videoDetails && info.videoDetails.title };
};

const viaYoutubei = async (videoUrl, kind) => {
  let mod;
  try { mod = await import('youtubei.js'); } catch (_) { const e = new Error('youtubei.js not installed'); e.skip = true; throw e; }
  const Innertube = mod.Innertube || (mod.default && (mod.default.Innertube || mod.default));
  const yt = await Innertube.create();
  const stream = await yt.download(extractId(videoUrl), kind === 'video'
    ? { type: 'video+audio', quality: 'best', format: 'mp4' }
    : { type: 'audio', quality: 'best', format: 'mp4' });
  const chunks = [];
  const reader = stream.getReader();
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(Buffer.from(value)); }
  const buffer = Buffer.concat(chunks);
  if (!looksLikeMedia(buffer, 20000)) throw new Error('youtubei: empty');
  return { buffer };
};

/* ---------- SaveTube (no API key, direct audio — usually the fastest source) ---------- */
const crypto = require('crypto');
const SAVETUBE_KEY = Buffer.from('C5D58EF67A7584E4A29F6C35BBC4EB12', 'hex');
const savetubeDecrypt = (b64) => {
  const data = Buffer.from(b64, 'base64');
  const iv = data.subarray(0, 16), enc = data.subarray(16);
  const decipher = crypto.createDecipheriv('aes-128-cbc', SAVETUBE_KEY, iv);
  return JSON.parse(Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8'));
};
const viaSaveTube = async (videoUrl, kind) => {
  const headers = { origin: 'https://yt.savetube.me', referer: 'https://yt.savetube.me/', 'User-Agent': UA };
  const { data: cdnRes } = await axios.get('https://media.savetube.vip/api/random-cdn', { timeout: 10000, headers: { 'User-Agent': UA } });
  const cdn = cdnRes && cdnRes.cdn;
  if (!cdn) throw new Error('savetube: no cdn');
  const { data: infoRes } = await axios.post(`https://yt.savetube.me/${cdn}/v2/info`, { url: videoUrl }, { timeout: 15000, headers });
  const meta = savetubeDecrypt(infoRes.data);
  const { data: dlRes } = await axios.post(`https://yt.savetube.me/${cdn}/download`, { downloadType: kind === 'video' ? 'video' : 'audio', quality: kind === 'video' ? 480 : 128, key: meta.key }, { timeout: 15000, headers });
  const link = dlRes && dlRes.data && dlRes.data.downloadUrl;
  if (!link) throw new Error('savetube: no download link');
  const buffer = await fetchBuffer(link, kind === 'video' ? VIDEO_MAX : AUDIO_MAX, 8000); // size limit + rejects HTML error pages
  return { buffer, title: meta.title };
};

/* ---------- yt-dlp (most reliable when the free APIs are down) ---------- */
// uses the binary from the `yt-dlp-exec` package (downloaded by npm install) or a `yt-dlp` on PATH
const ytdlpBin = () => {
  try { const c = require('yt-dlp-exec/src/constants'); if (c && c.YOUTUBE_DL_PATH && fs.existsSync(c.YOUTUBE_DL_PATH)) return c.YOUTUBE_DL_PATH; } catch (_) { /* not installed */ }
  return process.env.YTDLP_PATH || 'yt-dlp';
};
const viaYtDlp = (videoUrl, kind) => new Promise((resolve, reject) => {
  const os = require('os');
  const base = path.join(os.tmpdir(), `kk_yt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  let ffmpegPath = '';
  try { ffmpegPath = require('ffmpeg-static') || ''; } catch (_) {}
  const args = [...(ffmpegPath ? ['--ffmpeg-location', ffmpegPath] : []), '--no-playlist', '--no-warnings', '-q', '--max-filesize', kind === 'video' ? '90M' : '60M', '-o', `${base}.%(ext)s`,
    ...(kind === 'video' ? ['-f', 'best[ext=mp4][height<=480]/best[height<=480]/best', '--merge-output-format', 'mp4'] : ['-f', 'bestaudio[ext=m4a]/bestaudio']), videoUrl];
  require('child_process').execFile(ytdlpBin(), args, { timeout: 170000, maxBuffer: 1 << 24 }, (err) => {
    const file = fs.readdirSync(os.tmpdir()).map((f) => path.join(os.tmpdir(), f)).find((f) => f.startsWith(base));
    const cleanup = () => { try { fs.readdirSync(os.tmpdir()).forEach((f) => { if (path.join(os.tmpdir(), f).startsWith(base)) fs.unlinkSync(path.join(os.tmpdir(), f)); }); } catch (_) {} };
    if (err || !file) { cleanup(); const e = new Error(err && err.code === 'ENOENT' ? 'yt-dlp not installed' : 'yt-dlp failed'); if (err && err.code === 'ENOENT') e.skip = true; return reject(e); }
    try { const buffer = fs.readFileSync(file); cleanup(); resolve({ buffer }); } catch (e) { cleanup(); reject(e); }
  });
});

// WhatsApp only plays mp3 / m4a(aac) audio and mp4 video — convert anything else (webm / opus ...) with ffmpeg
const sniff = (buf) => {
  const head = buf.subarray(0, 16);
  if (head.subarray(0, 3).toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0)) return 'mp3';
  if (head.subarray(4, 8).toString('latin1') === 'ftyp') return /M4A|mp42|isom|M4V|iso2|dash/i.test(head.subarray(8, 12).toString('latin1')) ? 'mp4' : 'mp4';
  return 'other';
};
const normalize = async (res, kind) => {
  const type = sniff(res.buffer);
  if (kind === 'audio') {
    if (type === 'mp3') return { ...res, mime: 'audio/mpeg', ext: 'mp3' };
    try {
      const ff = require('./ffmpeg');
      const out = await ff.convert({ type: 'audio', buffer: res.buffer }, 'mp3', (i, o) => ['-i', i, '-vn', '-acodec', 'libmp3lame', '-b:a', '128k', o]);
      return { ...res, buffer: out, mime: 'audio/mpeg', ext: 'mp3' };
    } catch (e) { if (process.env.YT_DEBUG) console.error('[yt normalize]', e.message); }
    return { ...res, mime: type === 'mp4' ? 'audio/mp4' : 'audio/mpeg', ext: type === 'mp4' ? 'm4a' : 'mp3' };
  }
  if (type === 'mp4') return { ...res, mime: 'video/mp4', ext: 'mp4' };
  try {
    const ff = require('./ffmpeg');
    const out = await ff.convert({ type: 'video', buffer: res.buffer }, 'mp4', (i, o) => ['-i', i, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', o]);
    return { ...res, buffer: out, mime: 'video/mp4', ext: 'mp4' };
  } catch (_) { return { ...res, mime: 'video/mp4', ext: 'mp4' }; }
};

/* ---------- main: race everything ---------- */
const withTimeout = (p, ms) => {
  let t;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error('timeout')), ms); })]).finally(() => clearTimeout(t));
};
const any = (jobs) => new Promise((resolveAll, rejectAll) => {
  let left = jobs.length, errors = [];
  if (!left) return rejectAll(new Error('no sources'));
  jobs.forEach((j) => j.then(resolveAll, (e) => { errors.push(e); if (--left === 0) rejectAll(errors[errors.length - 1]); }));
});

const download = async (videoUrl, kind = 'audio') => {
  const builders = [...userApis(kind), ...(kind === 'video' ? VIDEO_APIS : AUDIO_APIS)];
  let pool = builders.filter((b) => healthy(nameOf(b)));
  if (!pool.length) pool = builders;
  const jobs = pool.map((b) => {
    const name = nameOf(b);
    return withTimeout(fromApi(b, videoUrl, kind), 100000).then(
      (r) => { mark(name, true); return r; },
      (e) => { mark(name, false); throw e; }
    );
  });
  // SaveTube needs no API key and is usually the fastest single source — it races from the start
  jobs.push(withTimeout(viaSaveTube(videoUrl, kind).then((r) => { mark('savetube', true); return r; }, (e) => { mark('savetube', false); throw e; }), 30000));
  // yt-dlp joins the race 2.5s late, so it only does work when the free APIs are slow or dead
  jobs.push(new Promise((r) => setTimeout(r, 2500)).then(() => withTimeout(viaYtDlp(videoUrl, kind), 175000)));
  try {
    const got = await any(jobs);
    return { ...(await normalize(got, kind)), kind, source: 'fast' };
  } catch (apiError) {
    let last = apiError;
    for (const fn of [viaYtdlCore, viaYoutubei]) {
      try { const got = await withTimeout(fn(videoUrl, kind), 150000); return { ...(await normalize(got, kind)), kind, source: 'js' }; }
      catch (e) { if (!e.skip) last = e; }
    }
    throw last;
  }
};

module.exports = { extractId, isYtUrl, watchUrl, search, resolve, download, __test: { sniff, normalize } };
