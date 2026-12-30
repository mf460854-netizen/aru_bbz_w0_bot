const fs = require('fs');
const path = require('path');

// Ported from Dinoror MD — database/islamicdatabase/sholawat.json (3 entries, with audio).
let SHOL = [];
try { SHOL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database', 'islamicdatabase', 'sholawat.json'), 'utf8')); } catch (_) {}

module.exports = {
  name: 'sholawat',
  alias: ['sholwt', 'sholawt'],
  category: 'islamic',
  description: 'sholawat + audio',
  run: async (ctx) => {
    if (!SHOL.length) return ctx.reply('⚠️ sholawat database not available');
    const q = (ctx.raw || '').trim().toLowerCase();
    let entry = q ? SHOL.find((s) => s.judul.toLowerCase().includes(q)) : SHOL[Math.floor(Math.random() * SHOL.length)];
    if (!entry) return ctx.reply('⚠️ not found. .sholawat [name]');
    await ctx.reply('*' + entry.judul.toUpperCase() + '*\n\n' + entry.isi);
    if (entry.audio) await ctx.send({ audio: { url: entry.audio }, mimetype: 'audio/ogg; codecs=opus', ptt: true });
  }
};
