// .hack2 [@user | name] — the prank as an animated terminal web view: lines type out, progress bars fill, ends with SUCCESS.
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const DEVICES = ['Redmi Note 12', 'Samsung A54', 'iPhone 13', 'Realme C55', 'Infinix Hot 30', 'Oppo A78', 'Vivo Y27'];
module.exports = {
  name: 'hack2',
  alias: ['hackweb', 'hackterminal'],
  category: 'fun',
  description: 'animated hacking prank (web view)',
  run: async (ctx) => {
    let target = ctx.raw.trim().slice(0, 30) || 'target';
    try {
      const { unwrap, contextInfo } = require('../lib/message');
      const c = contextInfo(unwrap(ctx.msg.message)) || {};
      const j = (c.mentionedJid && c.mentionedJid[0]) || c.participant;
      if (j) target = '+' + num(j);
    } catch (_) {}
    const info = { botName: webcmd.botName(ctx), target, ip: `${rnd(11, 223)}.${rnd(0, 255)}.${rnd(0, 255)}.${rnd(1, 254)}`, device: DEVICES[rnd(0, DEVICES.length - 1)], files: rnd(120, 980), pass: Math.random().toString(36).slice(2, 10) };
    return webcmd.reply(ctx, () => pages.hackPage(info), '💀 ' + sc('hack'), [`🎯 ${target}`, `🌐 ${info.ip}`, `📱 ${info.device}`, '', '✅ ' + sc('access granted'), '⚠️ ' + sc('just a prank')]);
  }
};
