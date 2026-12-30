// Turns whatever link you put in .env (or in the Telegram panel) into a REAL media file:
//   • direct .mp4 / .jpg / .gif link          -> used as it is
//   • a WEB PAGE link (videotourl, catbox pages, drive-style pages ...) -> the video / image inside the page is found and used
//   • a local path (assets/connect.mp4)       -> read from disk
// This is why a pasted "menu / dm / connect" link used to do nothing: the bot got an HTML page and tried to send it as a video.
const fs = require('fs');
const path = require('path');
const config = require('../config');

const ROOT = path.join(__dirname, '..');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const cache = new Map(); // original -> { at, url }
const TTL = 6 * 3600 * 1000;
const ORIGINAL = {};

const isHttp = (s) => /^https?:\/\//i.test(String(s || ''));
const localPath = (s) => (path.isAbsolute(s) ? s : path.join(ROOT, s));
const KIND_RE = { video: /\.(mp4|webm|mov|m4v|gif)(\?|#|$)/i, image: /\.(jpe?g|png|webp|gif)(\?|#|$)/i };

const abs = (base, link) => { try { return new URL(link.replace(/&amp;/g, '&'), base).href; } catch (_) { return ''; } };

// find the media link inside an HTML page
const fromHtml = (html, base, kind) => {
  const meta = (names) => {
    for (const n of names) {
      const re = new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${n}["']`, 'i');
      const m = html.match(re);
      if (m) return m[1] || m[2];
    }
    return '';
  };
  const found = [];
  if (kind === 'video') found.push(meta(['og:video:secure_url', 'og:video:url', 'og:video', 'twitter:player:stream']));
  else found.push(meta(['og:image:secure_url', 'og:image', 'twitter:image']));
  const tag = kind === 'video' ? /<(?:source|video)[^>]+src=["']([^"']+)["']/gi : /<img[^>]+src=["']([^"']+)["']/gi;
  for (const m of html.matchAll(tag)) found.push(m[1]);
  for (const m of html.matchAll(/"(?:contentUrl|url|src|file|videoUrl|video_url|downloadUrl)"\s*:\s*"([^"]+)"/gi)) found.push(m[1].replace(/\\\//g, '/'));
  for (const m of html.matchAll(/https?:\\?\/\\?\/[^"'\s<>\\]+?\.(?:mp4|webm|mov|gif|jpe?g|png|webp)(?:\?[^"'\s<>\\]*)?/gi)) found.push(m[0].replace(/\\\//g, '/'));
  const list = found.filter(Boolean).map((l) => abs(base, l)).filter(Boolean);
  return list.find((l) => KIND_RE[kind].test(l)) || list.find((l) => (kind === 'video' ? /video|mp4|stream/i : /image|img|photo/i).test(l)) || '';
};

// -> a link (or local path) that really is the media file
const direct = async (src, kind = 'video') => {
  const s = String(src || '').trim();
  if (!s) return '';
  if (!isHttp(s)) return fs.existsSync(localPath(s)) ? localPath(s) : '';
  const hit = cache.get(s);
  if (hit && Date.now() - hit.at < TTL) return hit.url;
  let url = s;
  try {
    const res = await fetch(s, { headers: { 'User-Agent': UA, Range: 'bytes=0-4095' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    if (/^(video|image|audio)\//.test(ct) || /octet-stream|application\/mp4/.test(ct)) url = res.url || s;
    else if (/html|text|json/.test(ct) || !ct) {
      const full = res.status === 206 ? await fetch(s, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(20000) }) : res;
      const html = await full.text();
      const found = fromHtml(html, res.url || s, kind);
      if (found) url = found;
    }
    try { if (res.body && !res.bodyUsed) res.body.cancel().catch(() => {}); } catch (_) {}
  } catch (_) { /* keep the original — the sender will try it as it is */ }
  cache.set(s, { at: Date.now(), url });
  return url;
};

// bytes of the media (links, pages or local files)
const loadBuffer = async (src, kind = 'video') => {
  const real = await direct(src, kind);
  if (!real) throw new Error('media link not found: ' + String(src).slice(0, 60));
  if (!isHttp(real)) return fs.readFileSync(real);
  const res = await fetch(real, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`media HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const head = buffer.subarray(0, 16).toString('latin1');
  if (/^\s*(<|\{)/.test(head)) throw new Error('that link is a web page, not a video / image');
  return buffer;
};

const KINDS = { pingVideo: 'video', menuGif: 'video', menuImage: 'image', connectImage: 'image', connectGif: 'video', dmImage: 'image', dmVideo: 'video', logo: 'image' };

// write the REAL links back into config.media (panel links win over .env)
const apply = async () => {
  let custom = null;
  try { custom = require('./custom'); } catch (_) {}
  for (const [key, kind] of Object.entries(KINDS)) {
    if (!(key in ORIGINAL)) ORIGINAL[key] = config.media[key] || '';
    const wanted = (custom && custom.mediaLink && custom.mediaLink(key)) || ORIGINAL[key];
    config.media[key] = wanted ? ((await direct(wanted, kind)) || wanted) : '';
  }
};
let readyPromise = null;
const ready = () => (readyPromise = readyPromise || apply().catch((e) => console.error('[mediaurl]', e.message)));
const refresh = () => { cache.clear(); readyPromise = null; return ready(); };

// Telegram wants {source: path} for local files and a plain link for web files
const tg = (v) => (isHttp(v) ? v : { source: v });

module.exports = { tg, direct, loadBuffer, apply, ready, refresh, isHttp, fromHtml };
