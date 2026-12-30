// Anime character image engine — one module, many aliases.
// .naruto / .sasuke / .itachi / .nezuko / .miku / .mikasa ... → random anime image.
// Keyless: nekos.best/api/v2/neko (fallback waifu.pics/sfw/waifu).
const { tr, react, sendImage } = require('../lib/shadow-util');
const CHARS = ['naruto', 'sasuke', 'itachi', 'kakashi', 'madara', 'sakura', 'nezuko', 'miku', 'mikasa', 'elaina', 'akiyama', 'ana', 'asuna', 'ayuzawa', 'boruto', 'chiho', 'deidara', 'doraemon', 'emilia', 'erza', 'gremory', 'hestia', 'husbu', 'inori', 'isuzu', 'itori', 'kaga', 'kagura', 'kaori', 'keneki', 'kotori', 'kurumi', 'loli', 'minato', 'nekonime', 'onepiece', 'rize', 'sagiri', 'tsunade', 'yotsuba', 'yuki', 'yumeko', 'art'];

module.exports = {
  name: 'naruto',
  alias: CHARS.filter((c) => c !== 'naruto'),
  category: 'image',
  description: 'random anime character image (nekos.best)',
  run: async (ctx) => {
    const who = ctx.matched || ctx.command;
    await react(ctx, '⏳');
    let url = null;
    try {
      const r = await fetch('https://nekos.best/api/v2/neko'); const d = await r.json();
      url = d && d.results && d.results[0] && d.results[0].url;
    } catch (_) {}
    if (!url) { try { const r2 = await fetch('https://api.waifu.pics/sfw/waifu'); const d2 = await r2.json(); url = d2 && d2.url; } catch (_) {} }
    if (!url) { await react(ctx, '❌'); return ctx.reply('⚠️ ' + tr(ctx, 'failed to fetch image')); }
    try { await sendImage(ctx, url, '✨ ' + who); await react(ctx, '✅'); }
    catch (e) { await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'failed to send image')); }
  }
};
