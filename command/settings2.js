// .settings2 — the whole group at a glance (web view): greetings, protections, mode — with the exact command to flip each one.
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const perm = require('../lib/perm');
const store = require('../lib/store');
const pack = require('../lib/antipack');
const config = require('../config');
const P = config.prefix;
const cp = (c) => ({ label: P + c, copy: P + c });
module.exports = {
  name: 'settings2',
  alias: ['groupsettings', 'gsettings', 'panel2'],
  category: 'group',
  description: 'group settings dashboard (web view, admins)',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!ctx.isOwner && !(await perm.admin(ctx))) return;
    const g = store.group(ctx.sessionId, ctx.jid);
    const md = await ctx.sock.groupMetadata(ctx.jid).catch(() => ({}));
    const gr = g.greeting || { welcome: { on: false }, goodbye: { on: false } };
    const st = pack.status(ctx.sessionId, ctx.jid);
    const ar = g.autoreply && (g.autoreply.on !== undefined ? g.autoreply.on : g.autoreply);
    const onoff = (v) => [v ? 'ON' : 'OFF', v ? 'on' : 'off'];
    const name = webcmd.botName(ctx);
    const color = (m) => (m === 'kick' ? 'off' : m === 'warn' ? 'gold' : 'on');
    const page = () => pages.infoPage({ botName: name, icon: '⚙️', title: md.subject || 'Group settings', sub: 'admin dashboard', pills: [st.on.length + ' protections on', (md.participants ? md.participants.length : '?') + ' members'],
      sections: [
        { title: 'Group', lines: [['💬 Who can send', md.announce ? 'ONLY ADMINS' : 'EVERYONE', md.announce ? 'gold' : 'on'], ['✏️ Edit group info', md.restrict ? 'ONLY ADMINS' : 'EVERYONE', md.restrict ? 'gold' : 'on'], ['🔒 Antilink lock', st.locked ? 'LOCKED (kick)' : 'free', st.locked ? 'on' : '']] },
        { title: 'Greetings & replies', lines: [['👋 Welcome', ...onoff(gr.welcome && gr.welcome.on)], ['🚪 Goodbye', ...onoff(gr.goodbye && gr.goodbye.on)], ['🤖 Auto reply', ...onoff(ar)]] },
        { title: 'Protections (' + st.on.length + ' on)', lines: st.on.length ? st.on.slice(0, 14).map((x) => [x.name, x.mode.toUpperCase(), color(x.mode)]) : [['nothing is on', '—', 'off']], chips: st.on.length > 14 ? ['+ ' + (st.on.length - 14) + ' more — ' + P + 'pr2'] : [] }
      ],
      buttons: [cp('welcome on'), cp('welcome off'), cp('goodbye on'), cp('goodbye off'), cp('protect high'), cp('anti all warn'), cp('antimedia warn'), cp('lockdown on'), cp('lockdown off'), cp('pr2')] });
    return webcmd.reply(ctx, page, '⚙️ ' + (md.subject || 'group'), [`welcome: ${gr.welcome && gr.welcome.on ? 'on' : 'off'}`, `goodbye: ${gr.goodbye && gr.goodbye.on ? 'on' : 'off'}`, `protections on: ${st.on.length}`]);
  }
};
