// .menu2 [category] [page] — the menu as an in-chat WEB VIEW (search box, tap-to-copy commands, "show more").
// .menu stays the classic menu.
const theme = require('../lib/theme');
const webmenu = require('../lib/webmenu');
const richhtml = require('../lib/richhtml');
module.exports = {
  name: 'menu2',
  alias: ['webmenu', 'menuweb'],
  category: 'system',
  description: 'web-view menu with search and tap-to-copy commands',
  run: async (ctx) => {
    try {
      if (await webmenu.trySend(ctx)) return;
    } catch (e) { console.error('[menu2]', e.message); }
    const ok = await richhtml.supported(ctx.sock).catch(() => false);
    return ctx.send({ text: theme.box('⚠️ ᴡᴇʙ ᴠɪᴇᴡ ᴜɴᴀᴠᴀɪʟᴀʙʟᴇ', [ok ? 'sending failed — check the console' : 'your WhatsApp library does not support in-chat web pages', '', `${ctx.prefix}menu  ➜  normal menu`, `${ctx.prefix}cmds  ➜  categories list`]) });
  }
};
