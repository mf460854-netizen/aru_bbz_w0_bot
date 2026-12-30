const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "meme",
  category: "fun",
  description: "random meme",
  run: async (ctx) => {

  try {
    const r = await fetch('https://meme-api.com/gimme');
    const j = await r.json();
    if (j && j.url) return ctx.send({ image: { url: j.url }, caption: j.title || '' });
  } catch (e) { console.error('[meme]', e.message); }
  return ctx.reply('⚠️ ' + sc('could not fetch a meme right now.'));

  }
};
