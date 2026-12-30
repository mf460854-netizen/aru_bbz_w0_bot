// .autotranslate <langcode> on|off   (group admin / owner)
// Every plain group message (not commands) gets translated and replied, UNLESS it is already in the target language.
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const store = require('../lib/store');

module.exports = {
  name: 'autotranslate',
  alias: ['atranslate', 'translateall'],
  category: 'group',
  description: 'auto-translate every message in this group into one language',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const g = store.group(ctx.sessionId, ctx.jid);
    const [a, b] = ctx.args;
    const v = String(a || '').toLowerCase();
    if (v === 'off') { g.autotranslate = null; store.save(ctx.sessionId); return ctx.send({ text: theme.box('❌ ᴀᴜᴛᴏᴛʀᴀɴsʟᴀᴛᴇ ᴏғғ', []) }); }
    const lang = (v === 'on' ? b : a || '').toLowerCase().trim();
    if (!/^[a-z]{2}(-[a-z]{2})?$/.test(lang)) return ctx.send({ text: theme.usageCard(`${ctx.prefix}autotranslate en on  ·  ${ctx.prefix}autotranslate off`) });
    g.autotranslate = lang; store.save(ctx.sessionId);
    return ctx.send({ text: theme.box('✅ ᴀᴜᴛᴏᴛʀᴀɴsʟᴀᴛᴇ ᴏɴ', [`ʟᴀɴɢᴜᴀɢᴇ : ${lang}`, '', 'ᴇᴋʜᴏɴ sᴀʙᴀʀ ᴍᴇssᴀɢᴇ ᴇɪ ᴠᴀsʜᴀʏ ᴀsʙᴇ! 🌐']) });
  }
};
