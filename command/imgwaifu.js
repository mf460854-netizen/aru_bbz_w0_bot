// waifu.pics image + reaction engine — one module, many aliases.
// .waifu / .neko / .cry / .hug / .pat / .kiss / .bonk / .slap ... → sfw image.
// Keyless: https://api.waifu.pics/sfw/{type} → { url }
const { tr, react, sendImage } = require('../lib/shadow-util');
const TYPES = ['waifu', 'neko', 'shinobu', 'megumin', 'awoo', 'smug', 'glomp'];

module.exports = {
  name: 'waifu',
  alias: TYPES.filter((t) => t !== 'waifu'),
  category: 'image',
  description: 'anime image / reaction (waifu.pics)',
  run: async (ctx) => {
    const type = ctx.matched || ctx.command;
    await react(ctx, '⏳');
    try {
      const r = await fetch('https://api.waifu.pics/sfw/' + type);
      const d = await r.json();
      if (!d || !d.url) throw new Error('no url');
      await sendImage(ctx, d.url, '✨ ' + type);
      await react(ctx, '✅');
    } catch (e) { console.error('[' + type + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'failed to fetch image')); }
  }
};
