// auto-added: .delplan — delete a plan  .delplan <id>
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
  name: 'delplan',
  alias: ['removeplan'],
  category: 'owner',
  description: 'delete a plan  .delplan <id>',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  return ctx.reply(shop.delPlan(ctx.args[0]) ? '✅ ' + sc('plan deleted') : '❌ ' + sc('no such plan'));
    } catch (e) {
      console.error('[delplan]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
