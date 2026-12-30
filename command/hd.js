const upscaler = require('../lib/scrape/upscaler');
const media = require('../lib/media');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Ported from Dinoror MD — cloudinary upscaler (takes a file path, so buffer is written to tmp first).
module.exports = {
  name: 'hd',
  alias: ['tohd'],
  category: 'tools',
  description: 'upscale an image to hd',
  run: async (ctx) => {
    const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (!dl || dl.type !== 'image') return ctx.reply('💡 reply to an image to upscale');
    let tmp = '';
    try {
      await ctx.reply('⏬ upscaling to hd...');
      tmp = path.join(os.tmpdir(), Date.now() + '.jpg');
      fs.writeFileSync(tmp, dl.buffer);
      const res = await upscaler(tmp);
      if (!res || !res.url) return ctx.reply('⚠️ upscaling failed');
      return ctx.send({ image: { url: res.url }, caption: 'HD Quality ✅\nResolusi: ' + res.width + 'x' + res.height });
    } catch (e) { console.error('[hd]', e.message); return ctx.reply('⚠️ ' + e.message); }
    finally { try { if (tmp) fs.unlinkSync(tmp); } catch (_) {} }
  }
};
