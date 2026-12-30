// Social downloader engine (TikTok · Instagram · Facebook · Twitter/X):
// every public API for the platform is asked AT THE SAME TIME, the first one that returns a real file wins.
// A dead API costs nothing. Add your own with  SOCIAL_APIS="tiktok|https://x/api?url={url},facebook|https://y/fb?u={url}"  in .env
const axios = require('axios');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';

const APIS = {
  tiktok: [
    'https://www.tikwm.com/api/?url={url}&hd=1',
    'https://api.tiklydown.eu.org/api/download/v5?url={url}',
    'https://api.siputzx.my.id/api/tiktok/v2?url={url}',
    'https://api.vreden.my.id/api/tiktok?url={url}',
    'https://apis.davidcyriltech.my.id/download/tiktok?url={url}',
    'https://api.ryzumi.vip/api/downloader/ttdl?url={url}',
    'https://api.nexoracle.com/downloader/tiktok-wm?apikey=free_key@maher_apis&url={url}'
  ],
  instagram: [
    'https://api.siputzx.my.id/api/d/igdl?url={url}',
    'https://api.vreden.my.id/api/igdownload?url={url}',
    'https://apis.davidcyriltech.my.id/instagram?url={url}',
    'https://api.ryzumi.vip/api/downloader/igdl?url={url}',
    'https://api.nexoracle.com/downloader/insta?apikey=free_key@maher_apis&url={url}'
  ],
  facebook: [
    'https://api.siputzx.my.id/api/d/facebook?url={url}',
    'https://api.vreden.my.id/api/fbdl?url={url}',
    'https://apis.davidcyriltech.my.id/facebook2?url={url}',
    'https://api.ryzumi.vip/api/downloader/fbdl?url={url}',
    'https://api.nexoracle.com/downloader/facebook?apikey=free_key@maher_apis&url={url}'
  ],
  twitter: [
    'https://api.siputzx.my.id/api/d/twitter?url={url}',
    'https://api.vreden.my.id/api/twitter?url={url}',
    'https://api.ryzumi.vip/api/downloader/twitter?url={url}',
    'https://api.nexoracle.com/downloader/twitter?apikey=free_key@maher_apis&url={url}'
  ]
};

const extra = (platform) => (process.env.SOCIAL_APIS || '').split(',').map((s) => s.trim()).filter((s) => s.startsWith(platform + '|')).map((s) => s.slice(platform.length + 1));

const IMG = /\.(jpe?g|png|webp)(\?|$)/i;
const links = (node, out = [], depth = 0, key = '') => {
  if (!node || depth > 7) return out;
  if (typeof node === 'string') { if (/^https?:\/\//i.test(node) && !/thumb|cover|avatar|profile|origin_cover|music|audio|sound/i.test(key)) out.push(node); return out; }
  if (Array.isArray(node)) { node.forEach((x) => links(x, out, depth + 1, key)); return out; }
  if (typeof node === 'object') for (const [k, v] of Object.entries(node)) links(v, out, depth + 1, k);
  return out;
};
// best first: hd / no-watermark / mp4
const rank = (u) => (/hdplay|hd|nowm|no_?watermark/i.test(u) ? 0 : /\.mp4/i.test(u) ? 1 : /video|play|download|dl/i.test(u) ? 2 : IMG.test(u) ? 4 : 3);

const fetchBuffer = async (url, max = 90 * 1024 * 1024) => {
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: max, maxBodyLength: max, maxRedirects: 6, headers: { 'User-Agent': UA } });
  const buf = Buffer.from(res.data);
  const head = buf.subarray(0, 24).toString('latin1');
  if (buf.length < 8000 || /^\s*[<{]/.test(head)) throw new Error('not media');
  const type = String(res.headers['content-type'] || '');
  const isImg = /^image\//.test(type) || IMG.test(url) || /^\xff\xd8|^\x89PNG|^RIFF/.test(head);
  return { buffer: buf, kind: isImg ? 'image' : 'video' };
};

const one = async (tpl, url) => {
  const { data } = await axios.get(tpl.replace('{url}', encodeURIComponent(url)), { timeout: 30000, headers: { 'User-Agent': UA } });
  if (data && (data.status === false || data.success === false || data.code === -1)) throw new Error('api error');
  const found = [...new Set(links(data && (data.data || data.result || data)))].sort((a, b) => rank(a) - rank(b)).slice(0, 6);
  if (!found.length) throw new Error('no link');
  const media = [];
  for (const l of found) {
    try { media.push(await fetchBuffer(l)); if (media.length >= 1 && media[0].kind === 'video') break; if (media.length >= 5) break; } catch (_) { /* next */ }
  }
  if (!media.length) throw new Error('download failed');
  const title = (data && ((data.data && (data.data.title || data.data.desc)) || (data.result && data.result.title) || data.title)) || '';
  return { media, title: typeof title === 'string' ? title : '' };
};

const any = (jobs) => new Promise((res, rej) => { let left = jobs.length, last; if (!left) return rej(new Error('none')); jobs.forEach((j) => j.then(res, (e) => { last = e; if (--left === 0) rej(last); })); });

const download = (platform, url) => any([...extra(platform), ...(APIS[platform] || [])].map((t) => one(t, url)));

module.exports = { download, APIS };
