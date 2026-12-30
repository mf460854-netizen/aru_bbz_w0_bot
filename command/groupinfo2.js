// auto-added web view: .groupinfo2 — group information web-view
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const { num } = require('../lib/util');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });

module.exports = {
  name: 'groupinfo2',
  alias: ['ginfoweb','webgroup'],
  category: 'group',
  description: 'group information web-view',
  run: async (ctx) => {
    try {
  const perm = require('../lib/perm'); if (!perm.group(ctx)) return;
  const md = await ctx.sock.groupMetadata(ctx.jid); const name = webcmd.botName(ctx);
  const admins = md.participants.filter((p) => p.admin); const when = md.creation ? new Date(md.creation * 1000).toLocaleDateString() : '—';
  const page = () => pages.infoPage({ botName: name, icon: '👥', title: md.subject || 'Group', sub: 'group information', pills: [md.participants.length + ' members', admins.length + ' admins'],
    sections: [
      { title: 'Details', rows: [['Created', when], ['Members', String(md.participants.length)], ['Admins', String(admins.length)], ['Who can send', md.announce ? 'only admins' : 'everyone'], ['Edit info', md.restrict ? 'only admins' : 'everyone'], ['Disappearing', md.ephemeralDuration ? Math.round(md.ephemeralDuration / 86400) + ' days' : 'off']] },
      ...(md.desc ? [{ title: 'Description', rows: [['', String(md.desc).slice(0, 300)]] }] : []),
      { title: 'Admins', chips: admins.slice(0, 20).map((a) => '+' + String(a.phoneNumber || a.id).split('@')[0].split(':')[0]) }
    ], buttons: [B('pr2'), B('lockdown on'), B('menu2')] });
  return webcmd.reply(ctx, page, '👥 ɢʀᴏᴜᴘ', [md.subject, md.participants.length + ' members']);
    } catch (e) {
      console.error('[groupinfo2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
