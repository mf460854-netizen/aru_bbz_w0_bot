// .disable <command> · .enable <command> · .disabled   (group admin / owner)
// A disabled command does nothing in that group (owners can still use it). In a private chat the owner switches it off for ALL chats.
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const store = require('../lib/store');
const { registry } = require('../lib/loader');

const listOf = (ctx) => (ctx.isGroup ? (store.group(ctx.sessionId, ctx.jid).disabled = store.group(ctx.sessionId, ctx.jid).disabled || [])
  : (store.load(ctx.sessionId).disabledAll = store.load(ctx.sessionId).disabledAll || []));
const KEEP = new Set(['disable', 'enable', 'disabled', 'menu', 'owner']);

const make = (name, mode) => ({
  name,
  alias: mode === 'list' ? ['disabledcmds'] : [],
  category: 'group',
  description: mode === 'list' ? 'list disabled commands' : `${name} a command here`,
  run: async (ctx) => {
    if (ctx.isGroup) { if (!(await perm.admin(ctx)) && !ctx.isOwner) return; } else if (!perm.owner(ctx)) return;
    const arr = listOf(ctx);
    if (mode === 'list') return ctx.send({ text: theme.box('🚫 ᴅɪsᴀʙʟᴇᴅ', [ctx.isGroup ? 'ᴛʜɪs ɢʀᴏᴜᴘ' : 'ᴀʟʟ ᴄʜᴀᴛs', '', ...(arr.length ? arr.map((c) => `${ctx.prefix}${c}`) : ['ɴᴏɴᴇ ✅'])]) });
    const target = String(ctx.args[0] || '').toLowerCase().replace(/^[./!#]/, '');
    const cmd = registry.get(target);
    if (!target || !cmd) return ctx.send({ text: theme.usageCard(`${ctx.prefix}${name} <ᴄᴏᴍᴍᴀɴᴅ ɴᴀᴍᴇ>`) });
    if (KEEP.has(cmd.name)) return ctx.send({ text: theme.box('⚠️ ɴᴏ', ['ᴇᴛᴀ ʙᴀɴᴅʜᴏ ᴋᴏʀᴀ ᴊᴀʙᴇ ɴᴀ 😅']) });
    const i = arr.indexOf(cmd.name);
    if (mode === 'off' && i < 0) arr.push(cmd.name);
    if (mode === 'on' && i >= 0) arr.splice(i, 1);
    store.save(ctx.sessionId);
    return ctx.send({ text: theme.box(mode === 'off' ? '🚫 ᴅɪsᴀʙʟᴇᴅ' : '✅ ᴇɴᴀʙʟᴇᴅ', [`${ctx.prefix}${cmd.name}`, ctx.isGroup ? 'ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ' : 'ɪɴ ᴀʟʟ ᴄʜᴀᴛs']) });
  }
});
module.exports = make('disable', 'off');
module.exports.__extra = [make('enable', 'on'), make('disabled', 'list')];
