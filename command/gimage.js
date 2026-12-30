// Ported from Dinoror MD — skyzopedia google image search. Sends up to 4 images.
module.exports = {
  name: 'gimage',
  category: 'search',
  description: 'google image search',
  run: async (ctx) => {
    const q = (ctx.raw || '').trim();
    if (!q) return ctx.reply('💡 .gimage <query>');
    try {
      const res = await fetch('https://api.skyzopedia.web.id/search/gimage?apikey=skyy&q=' + encodeURIComponent(q));
      const j = await res.json();
      const imgs = (j && j.result && j.result.images) || [];
      if (!imgs.length) return ctx.reply('⚠️ no images found');
      for (const v of imgs.slice(0, 4)) await ctx.send({ image: { url: v.imageUrl }, caption: 'Google Image: ' + q });
    } catch (e) { console.error('[gimage]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
