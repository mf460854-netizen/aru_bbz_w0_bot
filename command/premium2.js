// auto-added web view: .premium2 — premium status web-view
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const { num } = require('../lib/util');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });

module.exports = {
  name: 'premium2',
  alias: ['vipweb','webpremium'],
  category: 'info',
  description: 'premium status web-view',
  run: async (ctx) => {
    try {
  const prem = require('../lib/premium'); const db = prem.db(); const me = num(ctx.sender); const name = webcmd.botName(ctx);
  const u = db.users[me] || 0, g = ctx.isGroup ? (db.groups[ctx.jid] || 0) : 0;
  const row = (t) => (t > Date.now() ? ['✅ active', prem.leftText(t), 'on'] : ['❌ free', '—', 'off']);
  const page = () => pages.infoPage({ botName: name, icon: '💎', title: 'Premium', sub: 'unlock everything', pills: [prem.db().cmds.length + ' premium commands'],
    sections: [
      { title: 'Your status', lines: [['👤 You  ' + row(u)[0], row(u)[1], row(u)[2]], ...(ctx.isGroup ? [['👥 This group  ' + row(g)[0], row(g)[1], row(g)[2]]] : [])] },
      { title: 'Premium commands', chips: prem.db().cmds.length ? prem.db().cmds.map((c) => config.prefix + c) : ['none locked yet — everything is free'] },
      { title: 'How to get premium', rows: [['1', 'Ask an owner for a code'], ['2', config.prefix + 'redeem <code>'], ['3', 'Enjoy 💎']] }
    ], buttons: [B('redeem '), B('owner2'), B('menu2')] });
  return webcmd.reply(ctx, page, '💎 ᴘʀᴇᴍɪᴜᴍ', ['you: ' + row(u)[0] + ' ' + row(u)[1]]);
    } catch (e) {
      console.error('[premium2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
