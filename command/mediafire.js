const axios = require('axios');
const cheerio = require('cheerio');

// Ported from Dinoror MD — mediafire page scraper (Dinoror's was obfuscated; this re-implements the same contract).
module.exports = {
  name: 'mediafire',
  alias: ['mddl'],
  category: 'downloader',
  description: 'mediafire downloader',
  run: async (ctx) => {
    const url = (ctx.raw || '').trim();
    if (!url || !/mediafire\.com/i.test(url)) return ctx.reply('💡 .mediafire <mediafire url>');
    try {
      await ctx.reply('⏬ fetching mediafire...');
      const { data } = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10)' } });
      const $ = cheerio.load(data);
      const dl = $('a#downloadButton').attr('href') || $('a[aria-label="Download file"]').attr('href');
      if (!dl) return ctx.reply('⚠️ could not find download link');
      const name = decodeURIComponent(String(dl).split('/').pop()) || 'file';
      return ctx.send({ document: { url: dl }, fileName: name, caption: 'MediaFire Downloader ✅' });
    } catch (e) { console.error('[mediafire]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
