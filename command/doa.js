const fs = require('fs');
const path = require('path');

// Ported from Dinoror MD — database/islamicdatabase/doa.json (57 entries).
let DOA = [];
try { DOA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database', 'islamicdatabase', 'doa.json'), 'utf8')); } catch (_) {}

module.exports = {
  name: 'doa',
  category: 'islamic',
  description: 'daily prayer (doa)',
  run: async (ctx) => {
    if (!DOA.length) return ctx.reply('⚠️ doa database not available');
    const q = (ctx.raw || '').trim().toLowerCase();
    let entry = q ? DOA.find((d) => d.judul.toLowerCase().includes(q)) : DOA[Math.floor(Math.random() * DOA.length)];
    if (!entry) return ctx.reply('⚠️ not found. .doa [name]');
    return ctx.reply('*' + entry.judul.toUpperCase() + '*\n\n_' + entry.deskripsi + '_\n\n' + entry.arab + '\n\n*Latin:* _' + entry.latin + '_\n\n*Artinya:* \n' + entry.arti);
  }
};
