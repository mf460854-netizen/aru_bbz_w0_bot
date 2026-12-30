// auto-added: .buy2 — premium shop (web view)
const shop = require('../lib/shop');
const theme = require('../lib/theme');
const config = require('../config');
const { sc, num } = require('../lib/util');
const P = config.prefix;
const cur = () => shop.currency();
const payLines = () => { const p = shop.pay(); const r = Object.entries(p).filter(([, v]) => v).map(([k, v]) => '💳 ' + k + ' : ' + v); return r.length ? r : ['⚠️ ' + sc('payment numbers are not set yet — ask the owner')]; };
const planLines = () => shop.plans().map((p) => (p.type === 'group' ? '👥 ' : '👤 ') + p.id + ' — ' + p.name + ' — ' + p.price + ' ' + cur());
const ownersDM = () => config.ownerNumbers.slice(0, 3).map((n) => n + '@s.whatsapp.net');

module.exports = {
  name: 'buy2',
  alias: ['shopweb','webshop'],
  category: 'premium',
  description: 'premium shop (web view)',
  run: async (ctx) => {
    try {
  const webcmd = require('../lib/webcmd'); const pages = require('../lib/webpages'); const name = webcmd.botName(ctx);
  const pay = shop.pay(); const have = Object.entries(pay).filter(([, v]) => v);
  const page = () => pages.infoPage({ botName: name, icon: '💎', title: 'Premium Shop', sub: 'unlock everything', pills: [shop.plans().length + ' plans', cur()],
    sections: [
      { title: 'Choose a plan', lines: shop.plans().map((p) => [(p.type === 'group' ? '👥 ' : '👤 ') + p.name + '  (' + p.id + ')', p.price + ' ' + cur(), 'gold']) },
      { title: 'Send money to', lines: have.length ? have.map(([k, v]) => ['💳 ' + k.toUpperCase(), v, 'on']) : [['not set yet', '—', 'off']] },
      { title: 'Steps', rows: [['1', 'Send money to a number above'], ['2', P + 'paid <plan> <TrxID>'], ['3', 'Owner approves ➜ premium starts']] }
    ],
    buttons: [...shop.plans().slice(0, 4).map((p) => ({ label: '🛒 ' + P + 'paid ' + p.id, copy: P + 'paid ' + p.id + ' ' })), ...have.slice(0, 3).map(([k, v]) => ({ label: '📋 ' + k, copy: v })), { label: '📦 ' + P + 'myorders', copy: P + 'myorders' }] });
  return webcmd.reply(ctx, page, '💎 ' + sc('shop'), planLines());
    } catch (e) {
      console.error('[buy2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
