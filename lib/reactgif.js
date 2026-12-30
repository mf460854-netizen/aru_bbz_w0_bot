// Anime reaction clips for .kiss .slap .hug .pat .punch ... — a matching GIF is found (several free APIs raced),
// turned into a small mp4 (WhatsApp plays mp4 as a proper gif) and sent with "A kissed B".
const axios = require('axios');
const UA = 'Mozilla/5.0 Chrome/124 Safari/537.36';

// action -> { verb, emoji, names used by the APIs }
const ACTIONS = {
  kiss: { verb: 'ᴋɪssᴇᴅ', emoji: '💋' }, slap: { verb: 'sʟᴀᴘᴘᴇᴅ', emoji: '👋' }, hug: { verb: 'ʜᴜɢɢᴇᴅ', emoji: '🤗' },
  pat: { verb: 'ᴘᴀᴛᴛᴇᴅ', emoji: '🥰' }, punch: { verb: 'ᴘᴜɴᴄʜᴇᴅ', emoji: '👊', api: ['punch', 'slap'] }, kill: { verb: 'ᴋɪʟʟᴇᴅ', emoji: '🔪' },
  bite: { verb: 'ʙɪᴛ', emoji: '😬' }, lick: { verb: 'ʟɪᴄᴋᴇᴅ', emoji: '👅' }, cuddle: { verb: 'ᴄᴜᴅᴅʟᴇᴅ', emoji: '🫂' },
  poke: { verb: 'ᴘᴏᴋᴇᴅ', emoji: '👉' }, bonk: { verb: 'ʙᴏɴᴋᴇᴅ', emoji: '🔨' }, wink: { verb: 'ᴡɪɴᴋᴇᴅ ᴀᴛ', emoji: '😉' },
  blush: { verb: 'ʙʟᴜsʜᴇᴅ ᴀᴛ', emoji: '😊' }, wave: { verb: 'ᴡᴀᴠᴇᴅ ᴀᴛ', emoji: '👋' }, highfive: { verb: 'ɢᴀᴠᴇ ʜɪɢʜ-ғɪᴠᴇ ᴛᴏ', emoji: '🙌' },
  handhold: { verb: 'ʜᴇʟᴅ ʜᴀɴᴅ ᴏғ', emoji: '🤝' }, yeet: { verb: 'ʏᴇᴇᴛᴇᴅ', emoji: '🚀' }, bully: { verb: 'ʙᴜʟʟɪᴇᴅ', emoji: '😈' },
  cry: { verb: 'ᴄʀɪᴇᴅ ᴡɪᴛʜ', emoji: '😭' }, dance: { verb: 'ᴅᴀɴᴄᴇᴅ ᴡɪᴛʜ', emoji: '💃' }, smile: { verb: 'sᴍɪʟᴇᴅ ᴀᴛ', emoji: '😄' },
  happy: { verb: 'ɪs ʜᴀᴘᴘʏ ᴡɪᴛʜ', emoji: '😁' }, nom: { verb: 'ɴᴏᴍᴍᴇᴅ', emoji: '😋' }, cringe: { verb: 'ᴄʀɪɴɢᴇᴅ ᴀᴛ', emoji: '😖' },
  slay: { verb: 'sʟᴀʏᴇᴅ', emoji: '💅', api: ['smug'] }
};

const sources = (a) => {
  const names = (ACTIONS[a] && ACTIONS[a].api) || [a];
  const list = [];
  for (const n of names) {
    list.push(async () => (await axios.get(`https://api.waifu.pics/sfw/${n}`, { timeout: 12000, headers: { 'User-Agent': UA } })).data.url);
    list.push(async () => (await axios.get(`https://nekos.best/api/v2/${n}`, { timeout: 12000, headers: { 'User-Agent': UA } })).data.results[0].url);
    list.push(async () => (await axios.get(`https://api.otakugifs.xyz/gif?reaction=${n}`, { timeout: 12000, headers: { 'User-Agent': UA } })).data.url);
    list.push(async () => (await axios.get(`https://purrbot.site/api/img/sfw/${n}/gif`, { timeout: 12000, headers: { 'User-Agent': UA } })).data.link);
  }
  return list;
};

const any = (jobs) => new Promise((res, rej) => { let left = jobs.length, last; if (!left) return rej(new Error('none')); jobs.forEach((j) => j.then(res, (e) => { last = e; if (--left === 0) rej(last); })); });

// -> { buffer, mime, gif:boolean }
const fetchClip = async (action) => {
  const url = await any(sources(action).map((f) => f().then((u) => { if (!/^https?:\/\//.test(u || '')) throw new Error('no url'); return u; })));
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000, maxContentLength: 25 * 1024 * 1024, headers: { 'User-Agent': UA } });
  const gif = Buffer.from(res.data);
  const head = gif.subarray(0, 12);
  // some sources already serve mp4 — skip the (slow) re-encode in that case
  if (head.subarray(4, 8).toString('latin1') === 'ftyp') return { buffer: gif, mime: 'video/mp4', gif: true };
  // gif -> mp4 so WhatsApp plays it as a real animated gif. A static image is never sent for these commands —
  // if the conversion fails, the caller falls back to a text-only caption instead of a frozen picture.
  const ff = require('./ffmpeg');
  const mp4 = await ff.convert({ type: 'video', buffer: gif }, 'mp4', (i, o) => ['-i', i, '-movflags', '+faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '26', '-an', o]);
  return { buffer: mp4, mime: 'video/mp4', gif: true };
};

module.exports = { ACTIONS, fetchClip };
