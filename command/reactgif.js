// .kiss .slap .hug .pat .punch .kill .bite .lick .cuddle .poke .bonk .wink .blush .wave .highfive .handhold .yeet
// .bully .cry .dance .smile .happy .nom .cringe .slay  — reply to / tag / name somebody: a matching anime video + "A kissed B".
const theme = require('../lib/theme');
const { ACTIONS, fetchClip } = require('../lib/reactgif');
const { contextInfo, unwrap } = require('../lib/message');
const { num } = require('../lib/util');

const SELF = ['ᴡᴀɴᴛ ᴛᴏ ᴅᴏ ɪᴛ ᴛᴏ ʏᴏᴜʀsᴇʟғ? ᴏᴋᴀʏ... 🙈', 'ɴᴏ ᴏɴᴇ ᴇʟsᴇ? ᴛʜᴇɴ ᴍᴇ ᴛᴏ ʏᴏᴜ! 😏'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = {
  name: 'kiss',
  alias: Object.keys(ACTIONS).filter((k) => k !== 'kiss'),
  category: 'fun',
  description: 'anime reaction video: kiss slap hug pat punch ...',
  run: async (ctx) => {
    const action = ACTIONS[ctx.matched] ? ctx.matched : ctx.command;
    const a = ACTIONS[action];
    if (!a) return;
    const info = contextInfo(unwrap(ctx.msg.message)) || {};
    const target = (info.mentionedJid && info.mentionedJid[0]) || info.participant || null;
    const who = target || ctx.sender;
    ctx.sock.sendMessage(ctx.jid, { react: { text: a.emoji, key: ctx.msg.key } }).catch(() => {});
    const line = target && target !== ctx.sender
      ? `@${num(ctx.sender)} ${a.verb} @${num(target)} ${a.emoji}`
      : `@${num(ctx.sender)} ${a.verb} ${target ? 'ᴛʜᴇᴍsᴇʟᴠᴇs' : 'ᴇᴠᴇʀʏᴏɴᴇ'} ${a.emoji}`;
    const caption = theme.box(`${a.emoji} ${action.toUpperCase()}`, [line, ...(target ? [] : ['', `${ctx.prefix}${action} @ᴛᴀɢ / ʀᴇᴘʟʏ ᴋᴏʀᴏ`])]);
    const mentions = [...new Set([ctx.sender, who])];
    try {
      const clip = await fetchClip(action); // always a real mp4 clip now — never a static image
      return await ctx.sock.sendMessage(ctx.jid, { video: clip.buffer, gifPlayback: true, mimetype: 'video/mp4', caption, mentions }, { quoted: ctx.msg });
    } catch (e) {
      console.error(`[${action}]`, e.message);
      return ctx.send({ text: caption, mentions }); // no clip available -> the card alone
    }
  }
};
