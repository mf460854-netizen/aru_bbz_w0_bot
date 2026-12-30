// auto-added: .buy — premium plans, prices and how to pay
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
  name: 'buy',
  alias: ['shop','plans','premiumbuy'],
  category: 'premium',
  description: 'premium plans, prices and how to pay',
  run: async (ctx) => {
    try {
  return ctx.send({ text: theme.box('💎 ' + sc('premium shop'), [...planLines(), '', ...payLines(), '', '1️⃣ ' + sc('send the money (send money) to a number above'), '2️⃣ ' + P + 'paid <plan> <TrxID>', '    ' + sc('example') + ': ' + P + 'paid u30 9AB3XK7QM2', '3️⃣ ' + sc('the owner checks and approves — premium starts at once'), '', '🌐 ' + P + 'buy2   📦 ' + P + 'myorders']) });
    } catch (e) {
      console.error('[buy]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
