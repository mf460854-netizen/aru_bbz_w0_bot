const axios = require('axios');
const FormData = require('form-data');
const media = require('../lib/media');

// Ported from Dinoror MD (tourl) — uploads a replied media buffer to catbox.moe and returns the direct url.
// (Dinoror used pixhost via node-upload-images; catbox needs no extra dep and is reliable.)
module.exports = {
  name: 'tourl',
  category: 'tools',
  description: 'upload media to a url',
  run: async (ctx) => {
    const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (!dl || (dl.type !== 'image' && dl.type !== 'video' && dl.type !== 'sticker')) return ctx.reply('💡 reply to an image/video/sticker to upload');
    try {
      const ext = dl.type === 'video' ? 'mp4' : dl.type === 'sticker' ? 'webp' : 'jpg';
      const form = new FormData();
      form.append('reqtype', 'fileupload');
      form.append('fileToUpload', dl.buffer, { filename: 'upload.' + ext });
      const { data } = await axios.post('https://catbox.moe/user/api.php', form, { headers: form.getHeaders() });
      if (!/^https:/.test(data)) return ctx.reply('⚠️ upload failed');
      return ctx.reply('✅ uploaded:\n' + data);
    } catch (e) { console.error('[tourl]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
