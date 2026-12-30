// auto-added web view: .alive2 — bot alive card (web view)
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });

module.exports = {
  name: 'alive2',
  alias: ['aliveweb','webalive'],
  category: 'info',
  description: 'bot alive card (web view)',
  run: async (ctx) => {
    try {
  const pingcard = require('../lib/pingcard'); const loader = require('../lib/loader'); const s = pingcard.stats(); const name = webcmd.botName(ctx);
  const page = () => pages.infoPage({ botName: name, icon: '💚', title: name, sub: 'i am alive', live: true, pills: ['Prefix ' + config.prefix, loader.all().length + ' commands', 'up ' + s.up],
    sections: [{ title: 'Status', tiles: [{ i: '🟢', v: 'ONLINE', l: 'STATE' }, { i: '⏱', v: s.up, l: 'UPTIME' }, { i: '🧠', v: s.cpu + '%', l: 'CPU' }, { i: '💾', v: s.ramText, l: 'RAM' }] }, { title: 'Quick start', chips: [config.prefix + 'menu', config.prefix + 'menu2', config.prefix + 'p', config.prefix + 'owner2', config.prefix + 'pair2'] }],
    buttons: [B('menu'), B('menu2'), B('p'), B('pair2')] });
  return webcmd.reply(ctx, page, '💚 ᴀʟɪᴠᴇ', ['online', 'up ' + s.up]);
    } catch (e) {
      console.error('[alive2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
