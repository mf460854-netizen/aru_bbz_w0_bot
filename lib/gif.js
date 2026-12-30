// Real WhatsApp GIF: an mp4 sent as a plain videoMessage with gifPlayback:true.
// This is the only layout WhatsApp always auto-plays + loops like a GIF.
// (A video inside a buttonsMessage header is drawn as a normal video with a play button.)
const config = require('../config');
const mediaurl = require('./mediaurl');

let cached = null; // { url, buffer } — mp4 is downloaded once, then reused

const loadBuffer = async (url) => {
  if (cached && cached.url === url) return cached.buffer;
  const buffer = await mediaurl.loadBuffer(url, 'video');
  cached = { url, buffer };
  return buffer;
};

// sendGif(sock, jid, { caption, mentions, quoted }) -> message, or throws when both ways fail
const sendGif = async (sock, jid, { caption = '', mentions = [], quoted, url } = {}) => {
  await mediaurl.ready();
  const src = url || config.media.menuGif;
  if (!src) throw new Error('MENU_GIF_URL is not set');
  const opts = quoted ? { quoted } : {};
  const base = { gifPlayback: true, mimetype: 'video/mp4', caption, mentions };
  try {
    return await sock.sendMessage(jid, { ...base, video: { url: src } }, opts);
  } catch (error) {
    console.error('[gif url]', error.message);
  }
  // second try: download the mp4 ourselves and upload the bytes
  return sock.sendMessage(jid, { ...base, video: await loadBuffer(src) }, opts);
};

module.exports = { sendGif };
