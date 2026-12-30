// auto-added web view: .pr2 — protection panel web-view for this group
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const { num } = require('../lib/util');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });

module.exports = {
  name: 'pr2',
  alias: ['protectweb','webpr'],
  category: 'protection',
  description: 'protection panel web-view for this group',
  run: async (ctx) => {
    try {
  const perm = require('../lib/perm'); if (!perm.group(ctx)) return;
  const pack = require('../lib/antipack'); const st = pack.status(ctx.sessionId, ctx.jid); const name = webcmd.botName(ctx);
  const colour = (m) => (m === 'kick' ? 'off' : m === 'warn' ? 'gold' : 'on');
  const page = () => pages.infoPage({ botName: name, icon: '🛡️', title: 'Protection', sub: 'this group', pills: [st.on.length + ' on', st.off.length + ' off', st.locked ? 'antilink locked' : 'antilink free'],
    sections: [
      { title: '🟢 Active (' + st.on.length + ')', lines: st.on.length ? st.on.map((x) => [x.name, x.mode.toUpperCase(), colour(x.mode)]) : [['nothing is on', '—', 'off']] },
      { title: '⚪ Off (' + st.off.length + ')', chips: st.off.map((x) => x.name) }
    ], buttons: [B('anti all warn'), B('anti all kick'), B('antimedia kick'), B('protect high'), B('lockdown on'), B('panic on')] });
  return webcmd.reply(ctx, page, '🛡️ ᴘʀᴏᴛᴇᴄᴛɪᴏɴ', st.on.map((x) => x.name + ' ➜ ' + x.mode));
    } catch (e) {
      console.error('[pr2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
