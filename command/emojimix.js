const axios = require('axios');
const sharp = require('sharp');

// Ported from Dinoror MD — Tenor emoji_kitchen mix -> webp sticker.
module.exports = {
  name: 'emojimix',
  category: 'creator',
  description: 'mix two emojis into a sticker',
  run: async (ctx) => {
    const parts = (ctx.raw || '').split(/\s+/);
    if (parts.length < 2) return ctx.reply('💡 .emojimix 😂 🤣');
    const [e1, e2] = parts;
    try {
      const url = 'https://tenor.googleapis.com/v2/featured?key=&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v5&q=' + encodeURIComponent(e1) + '_' + encodeURIComponent(e2);
      const res = await fetch(url);
      const j = await res.json();
      if (!j || !j.results || !j.results[0]) return ctx.reply('⚠️ no mix found for those emojis');
      const r = await axios.get(j.results[0].url, { responseType: 'arraybuffer' });
      const webp = await sharp(Buffer.from(r.data)).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90 }).toBuffer();
      return ctx.send({ sticker: webp });
    } catch (e) { console.error('[emojimix]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
