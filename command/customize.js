const config = require('../config');
const perm = require('../lib/perm');
const buttons = require('../lib/buttons');
const thumb = require('../lib/thumb');
const custom = require('../lib/custom');
const { sc } = require('../lib/util');

// .customize — small menu with [set menu image] [set reply card] [set bot name]
// everything is saved for THIS session only (each bot user has their own settings)
module.exports = {
  name: 'customize',
  category: 'system',
  description: 'customize ALL bots (menu image, reply card, bot name) — master owner only',
  run: async (ctx) => {
    if (!perm.master(ctx)) return;
    const id = ctx.sessionId;

    if ((ctx.args[0] || '').toLowerCase() === 'reset') {
      custom.reset(id);
      return ctx.reply(`✅ ${sc('customization reset to default!')}`);
    }

    const own = custom.menuImage(id);
    const card = custom.card(id);
    const name = custom.ownBotName(id);
    const p = ctx.prefix;

    const caption = [
      '✦「 🎨 𝐂𝐔𝐒𝐓𝐎𝐌𝐈𝐙𝐄 」✦',
      '',
      `╭─ 🖼️ ${sc('menu image')} ➜ ${own ? sc('custom') + ' ✅' : sc('default')}`,
      `├─ 💌 ${sc('reply card')} ➜ ${card.number ? `${card.number} • ${card.name || sc('no name')}` : sc('default')}`,
      `╰─ ✏️ ${sc('bot name')} ➜ ${name || sc('default')}`,
      '',
      `♡ ${sc('tap a button below to change it.')}`,
      `♡ ${sc('this changes ALL connected bots!')}`
    ].join('\n');

    const list = [
      { text: `🖼️ ${sc('set menu image')}`, id: `${p}setmenuimage` },
      { text: `💌 ${sc('set reply card')}`, id: `${p}setcard` },
      { text: `✏️ ${sc('set bot name')}`, id: `${p}setbotname` }
    ];

    try {
      const image = config.media.menuImage || config.media.connectImage;
      return await buttons.sendLocation(ctx.sock, ctx.jid, {
        title: custom.botName(id),
        address: `${p}customize`,
        thumbnail: own ? await thumb.fromBuffer(own) : await thumb.make(image),
        caption,
        footer: custom.botName(id),
        buttons: list,
        mentions: []
      });
    } catch (error) {
      console.error('[customize]', error.message);
    }

    // buttons failed — same menu as plain text
    return ctx.send({
      text: `${caption}\n\n${list.map((b) => `◽ ${b.id}`).join('\n')}`
    });
  }
};
