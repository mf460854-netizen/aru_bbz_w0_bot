const JadwalSholat = require('../lib/scrape/jadwalsholat');

// Ported from Dinoror MD — jadwalsholat.org scraper with a big city lookup table.
module.exports = {
  name: 'jadwalsholat',
  alias: ['sholat'],
  category: 'islamic',
  description: 'prayer schedule by city',
  run: async (ctx) => {
    const city = (ctx.raw || '').trim() || 'jakarta';
    try {
      const res = await JadwalSholat(city);
      const p = res && res.schedules;
      if (!p) return ctx.reply('⚠️ city not found');
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      const ims = (res.fiqhs && res.fiqhs.imsyak) ? res.fiqhs.imsyak.split(' ')[0] : '-';
      return ctx.reply('🕌 Jadwal Sholat: ' + cap(city) + '\n\nImsyak: ' + ims + '\nShubuh: ' + (p.shubuh || '-') + '\nDzuhur: ' + (p.dzuhur || '-') + '\nAshr: ' + (p.ashr || '-') + '\nMaghrib: ' + (p.maghrib || '-') + '\nIsya: ' + (p.isya || '-'));
    } catch (e) { console.error('[jadwalsholat]', e.message); return ctx.reply('⚠️ ' + e.message); }
  }
};
