// auto-added: .setpay — set the payment numbers  .setpay bkash|nagad|rocket <number>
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
  name: 'setpay',
  alias: ['paynumber'],
  category: 'owner',
  description: 'set the payment numbers  .setpay bkash|nagad|rocket <number>',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const [m, n] = ctx.args; if (!m || !n || !shop.setPay(m.toLowerCase(), n)) return ctx.reply(theme.usageCard(P + 'setpay bkash|nagad|rocket 01XXXXXXXXX'));
  return ctx.reply('✅ ' + m.toLowerCase() + ' : ' + shop.pay()[m.toLowerCase()]);
    } catch (e) {
      console.error('[setpay]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
