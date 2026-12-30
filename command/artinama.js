const axios = require('axios');
const cheerio = require('cheerio');

// Ported from Dinoror MD — primbon.com arti nama scraper.
module.exports = {
  name: 'artinama',
  category: 'tools',
  description: 'meaning of a name',
  run: async (ctx) => {
    const name = (ctx.raw || '').trim();
    if (!name) return ctx.reply('💡 .artinama <name>');
    try {
      const { data } = await axios.get('https://www.primbon.com/arti_nama.php?nama1=' + encodeURIComponent(name) + '&proses=+Submit%21+', {
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36', 'x-requested-with': 'mark.via.gp', 'Accept': 'text/html' }
      });
      const $ = cheerio.load(data);
      let arti = '';
      $('body center').each((i, el) => {
        const t = $(el).text();
        if (t.includes('memiliki arti:')) arti = t.split('memiliki arti:')[1].trim().split('\n')[0];
      });
      if (!arti) return ctx.reply('⚠️ meaning for "' + name + '" not found');
      return ctx.reply('Arti nama ' + name + ': ' + arti);
    } catch (e) { console.error('[artinama]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
