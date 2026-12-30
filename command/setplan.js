// auto-added: .setplan — create / edit a plan  .setplan <id> <days> <price> <user|group> [name]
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
  name: 'setplan',
  alias: ['addplan'],
  category: 'owner',
  description: 'create / edit a plan  .setplan <id> <days> <price> <user|group> [name]',
  run: async (ctx) => {
    try {
  if (!ctx.isOwner) return;
  const [id, days, price, type, ...name] = ctx.args; if (!id || !days || !price) return ctx.reply(theme.usageCard(P + 'setplan u30 30 150 user Premium 30 days'));
  const p = shop.setPlan({ id, days, price, type, name: name.join(' ') }); if (!p) return ctx.reply('❌ ' + sc('bad plan id'));
  return ctx.reply('✅ ' + p.id + ' — ' + p.name + ' — ' + p.price + ' ' + cur() + ' (' + p.type + ')');
    } catch (e) {
      console.error('[setplan]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
