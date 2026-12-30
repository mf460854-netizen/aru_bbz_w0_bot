const shortenUrl = require('../lib/scrape/shorturl');

// Ported from Dinoror MD — tinyurl shortener (scrape/shorturl.js).
module.exports = {
  name: 'shorturl',
  category: 'tools',
  description: 'shorten a url (tinyurl)',
  run: async (ctx) => {
    const url = (ctx.raw || '').trim();
    if (!url) return ctx.reply('💡 .shorturl <url>');
    try {
      const out = await shortenUrl.tinyUrl(url);
      if (!out) return ctx.reply('⚠️ could not shorten');
      return ctx.reply('✅ shortened:\nOriginal: ' + url + '\nShort: ' + out);
    } catch (e) { console.error('[shorturl]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
