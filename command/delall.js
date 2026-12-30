// .delall — reply to ONE member's message: every message that member sent (that the bot has seen) is deleted.
// Admin only · the bot must be admin · owners can't be wiped by anyone but an owner.
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const groups = require('../lib/group');
const msglog = require('../lib/msglog');
const config = require('../config');
const { num } = require('../lib/util');
const { contextInfo, unwrap } = require('../lib/message');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  name: 'delall',
  alias: ['deleteall', 'wipeuser', 'clearuser'],
  category: 'admin',
  description: 'reply to a member → delete all of their messages',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx))) return;

    const info = contextInfo(unwrap(ctx.msg.message));
    const target = info && info.participant;
    if (!info || !info.quotedMessage || !target) {
      return ctx.send({ text: theme.usageCard(`ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴍᴇᴍʙᴇʀ's ᴍᴇssᴀɢᴇ ᴡɪᴛʜ ${ctx.prefix}ᴅᴇʟᴀʟʟ`) });
    }

    const md = await perm.metaOf(ctx);
    const ids = md ? [...groups.identities(md.participants, target, info.participantAlt)] : [num(target)];

    // never wipe the bot itself or an owner (unless an owner asks)
    const botMe = [ctx.sock.user && ctx.sock.user.id, ctx.sock.user && ctx.sock.user.lid].filter(Boolean).map(num);
    if (ids.some((i) => botMe.includes(i))) return ctx.reply('😂 ' + 'ᴀᴍᴀʀ ɴɪᴊᴇʀ ᴍᴇssᴀɢᴇ ɴɪᴊᴇ ᴍᴜᴄʜʙᴏ? ᴍᴀᴛʜᴀ ᴋʜᴀʀᴀᴘ?');
    if (!ctx.isOwner && ids.some((i) => config.isOwnerNumber(i))) {
      return ctx.send({ text: theme.denyCard('owner', ctx.sender), mentions: [ctx.sender] });
    }

    ctx.sock.sendMessage(ctx.jid, { react: { text: '🧹', key: ctx.msg.key } }).catch(() => {});

    // the replied message first (even if it was sent before the bot started), then everything the log has
    const list = msglog.collect(ctx.sessionId, ctx.jid, ids);
    if (info.stanzaId && !list.some((e) => e.id === info.stanzaId)) list.unshift({ id: info.stanzaId, participant: target });

    let done = 0, failed = 0;
    const queue = [...list];
    const worker = async () => {
      while (queue.length) {
        const e = queue.shift();
        try {
          await ctx.sock.sendMessage(ctx.jid, { delete: { remoteJid: ctx.jid, fromMe: Boolean(e.fromMe), id: e.id, participant: e.participant || target } });
          done++;
        } catch (_) { failed++; }
        await sleep(110); // quick, but gentle enough for WhatsApp
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    msglog.forget(ctx.sessionId, ctx.jid, ids);

    return ctx.send({
      text: theme.box('🧹 ᴅᴇʟᴀʟʟ ᴅᴏɴᴇ', [
        `ᴜsᴇʀ : @${num(target)}`,
        `ᴅᴇʟᴇᴛᴇᴅ : ${done}`,
        ...(failed ? [`ғᴀɪʟᴇᴅ : ${failed}`] : []),
        '',
        done ? 'ᴏᴛᴀʀ sᴀʙ ᴍᴇssᴀɢᴇ ᴜᴅᴀɪʏᴀ ᴅɪʟᴀᴍ! 🧹💨' : 'ᴋɪᴄʜᴜ ᴘᴀɪʟᴀᴍ ɴᴀ... ᴍᴏᴛᴏ ᴏɴʟɪɴᴇ ᴛʜᴀᴋᴀʀ ᴀɢᴇʀ ᴍᴇssᴀɢᴇ ᴀᴍɪ ᴅᴇᴋʜɪɴɪ 😅',
        'ᴋᴀᴋᴀsʜɪ ᴅᴇᴋʜᴛᴇsᴇ! 🥷'
      ]),
      mentions: [target]
    });
  }
};
