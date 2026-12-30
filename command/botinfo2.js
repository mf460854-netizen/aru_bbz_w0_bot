// auto-added web view: .botinfo2 — bot information web-view
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const { num } = require('../lib/util');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });

module.exports = {
  name: 'botinfo2',
  alias: ['aboutweb','webabout'],
  category: 'info',
  description: 'bot information web-view',
  run: async (ctx) => {
    try {
  const loader = require('../lib/loader'); const pingcard = require('../lib/pingcard'); const name = webcmd.botName(ctx);
  const all = loader.all(); const cats = {}; for (const c of all) cats[c.category || 'other'] = (cats[c.category || 'other'] || 0) + 1;
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 8); const s = pingcard.stats();
  const page = () => pages.infoPage({ botName: name, icon: '🦊', title: name, sub: 'multi-session whatsapp bot', live: true, pills: ['v' + require('../package.json').version, all.length + ' commands', 'Prefix ' + config.prefix],
    sections: [
      { title: 'About', rows: [['Creator', pages.CREATOR], ['Library', 'Baileys'], ['Runtime', 'Node ' + s.node.replace('v', '')], ['Uptime', s.up], ['Categories', String(Object.keys(cats).length)]] },
      { title: 'Biggest categories', bars: top.map(([k, n], i) => ({ l: pages.icon(k) + ' ' + k.toUpperCase(), p: (n / top[0][1]) * 100, t: n + ' cmds', c: ['#a855f7,#ec4899', '#38bdf8,#6366f1', '#34d399,#10b981', '#fbbf24,#f97316'][i % 4] })) },
      { title: 'Highlights', chips: ['🛡 Auto moderation', '💎 Premium codes', '🪙 Economy & games', '🎫 Support tickets', '🎵 Song / video download', '🤖 AI chat & voice', '📢 Group status', '🌐 Web dashboard'] }
    ], buttons: [B('menu2'), B('p'), B('owner2'), B('premium2')] });
  const shown = await webcmd.reply(ctx, page, '🤖 ʙᴏᴛ ɪɴғᴏ', [name, all.length + ' commands', 'creator: ' + pages.CREATOR]);
  // the intro video (all features, with voice-over) follows the web card
  try { await require('../lib/introvideo').send(ctx, '🎬 ' + name + ' — ' + config.prefix + 'cv'); } catch (e) { console.error('[botinfo2 video]', e.message); }
  return shown;
    } catch (e) {
      console.error('[botinfo2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
