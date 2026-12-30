const axios = require('axios');
const sharp = require('sharp');

// Ported from Dinoror MD — brat.siputzx.my.id sticker generator (image -> webp sticker).
module.exports = {
  name: 'brat',
  category: 'creator',
  description: 'brat text sticker',
  run: async (ctx) => {
    const text = (ctx.raw || '').trim();
    if (!text) return ctx.reply('💡 .brat <text>');
    try {
      const url = 'https://brat.siputzx.my.id/image?text=' + encodeURIComponent(text) + '&background=%23ffffff&color=%23000000&emojiStyle=apple';
      const res = await axios.get(url, { responseType: 'arraybuffer' });
      const webp = await sharp(Buffer.from(res.data)).resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } }).webp({ quality: 90 }).toBuffer();
      return ctx.send({ sticker: webp });
    } catch (e) { console.error('[brat]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
