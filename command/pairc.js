// .pairc (owner) — posts the PAIR PORTAL web view: cover picture, bots online, ping and a form where anybody enters
// a number, gets a code and links. Each visitor only sees their own code.
//   .pairc          -> the official WhatsApp channel (NEWSJID_1) if set, otherwise this chat
//   .pairc here     -> this chat
const theme = require('../lib/theme');
const config = require('../config');
const richhtml = require('../lib/richhtml');
const pages = require('../lib/webpages');
const { sc } = require('../lib/util');

module.exports = {
  name: 'pairc',
  alias: ['pairportal', 'pairchannel'],
  category: 'owner',
  description: 'post the public pair portal web view (owner)',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const base = String(process.env.PANEL_URL || '').replace(/\/$/, '');
    const channel = (config.whatsapp.newsletters || [])[0];
    const here = (ctx.args[0] || '').toLowerCase() === 'here';
    const target = !here && channel ? channel : ctx.jid;
    const name = config.botName;
    const link = base ? base + '/pair' : '';
    try {
      if (await richhtml.supported(ctx.sock)) {
        await richhtml.send(ctx.sock, target, pages.pairPortalPage({ botName: name, base, prefix: config.prefix }), target === ctx.jid ? ctx.msg : undefined);
        if (target !== ctx.jid) await ctx.reply('✅ ' + sc('pair portal posted in the channel'));
      } else {
        throw new Error('web view not supported');
      }
    } catch (e) {
      console.error('[pairc]', e.message);
      const text = theme.box('🔗 ' + sc('pair portal'), [link ? '🌐 ' + link : sc('set PANEL_URL in .env to get a public link'), '', sc('open the link, enter your number, get your code, link — only you see your code'), '', `${config.prefix}pair 8801XXXXXXXXX  ➜  ${sc('or pair right here in whatsapp')}`]);
      try { await ctx.sock.sendMessage(target, { text }); } catch (_) { await ctx.send({ text }); }
      await ctx.reply('⚠️ ' + sc('web view could not be posted there — sent the link as text instead') + ': ' + e.message);
    }
    if (!base) await ctx.reply('💡 ' + sc('add PANEL_URL=http://your-server-ip:port to .env so the portal can talk to your server'));
  }
};
