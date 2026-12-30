// .cooldown <command> <seconds>   ·   .cooldown <command> 0 (remove)   ·   .cooldown list    (group admin / owner)
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const cd = require('../lib/cooldown');
const { registry } = require('../lib/loader');

module.exports = {
  name: 'cooldown',
  alias: ['cmdcooldown', 'ratelimit'],
  category: 'group',
  description: 'per-command cooldown / anti-spam for this group',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const [a, b] = ctx.args;
    if (String(a || '').toLowerCase() === 'list') {
      const m = cd.map(ctx.sessionId, ctx.jid);
      const keys = Object.keys(m);
      return ctx.send({ text: theme.box('⏳ ᴄᴏᴏʟᴅᴏᴡɴs', keys.length ? keys.map((k) => `${ctx.prefix}${k} : ${m[k]}s`) : ['ɴᴏɴᴇ sᴇᴛ']) });
    }
    const name = String(a || '').toLowerCase().replace(/^[./!#]/, '');
    const cmd = registry.get(name);
    const seconds = Number(b);
    if (!cmd || !Number.isFinite(seconds) || seconds < 0) return ctx.send({ text: theme.usageCard(`${ctx.prefix}cooldown <ᴄᴏᴍᴍᴀɴᴅ> <sᴇᴄᴏɴᴅs>  ·  ${ctx.prefix}cooldown <ᴄᴏᴍᴍᴀɴᴅ> 0  ·  ${ctx.prefix}cooldown list`) });
    cd.set(ctx.sessionId, ctx.jid, cmd.name, seconds);
    return ctx.send({ text: theme.box(seconds ? '✅ ᴄᴏᴏʟᴅᴏᴡɴ sᴇᴛ' : '🗑 ᴄᴏᴏʟᴅᴏᴡɴ ʀᴇᴍᴏᴠᴇᴅ', [`${ctx.prefix}${cmd.name}${seconds ? ` : ${seconds}s` : ''}`]) });
  }
};
