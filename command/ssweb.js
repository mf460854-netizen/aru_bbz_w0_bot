const ssweb = require('../lib/scrape/ssweb');

// Ported from Dinoror MD — screenshotmachine scraper. device = desktop|tablet|phone.
module.exports = {
  name: 'ssweb',
  category: 'tools',
  description: 'screenshot a website',
  run: async (ctx) => {
    const parts = (ctx.raw || '').split(/\s+/);
    const url = parts[0];
    const device = parts[1] || 'desktop';
    if (!url) return ctx.reply('💡 .ssweb <url> [desktop|tablet|phone]');
    try {
      await ctx.reply('⏬ taking screenshot (' + device + ')...');
      const buf = await ssweb(url, device);
      if (!buf || buf.length < 500) return ctx.reply('⚠️ screenshot failed');
      return ctx.send({ image: buf, caption: 'SSWEB ✅\nTarget: ' + url + '\nDevice: ' + device });
    } catch (e) { console.error('[ssweb]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
