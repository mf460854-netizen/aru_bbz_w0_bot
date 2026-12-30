const perm = require('../lib/perm');
const { sc } = require('../lib/util');
const groups = require('../lib/group');
const status = require('../lib/status');

const user = (j) => String(j || '').split('@')[0].split(':')[0];

// contextInfo of the reply, whatever message type the reply is
const ctxOf = (msg) => {
  const m = msg && msg.message;
  if (!m) return null;
  for (const k of Object.keys(m)) {
    const ci = m[k] && typeof m[k] === 'object' && m[k].contextInfo;
    if (ci && ci.quotedMessage) return ci;
  }
  return null;
};

// delete one of the bot's OWN statuses from status@broadcast by id
const deleteOwnStatus = async (sock, id) => {
  try {
    await sock.sendMessage('status@broadcast', { delete: { remoteJid: 'status@broadcast', fromMe: true, id } });
    status.remove(id);
    return true;
  } catch (_) { return false; }
};

module.exports = {
  name: 'delgstatus',
  alias: ['delstatus'],
  category: 'status',
  description: 'delete a status (reply to it) or all own statuses',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;

    // .delgstatus <id>  -> delete one status by id (from .allgstatus)
    if (ctx.args[0] && /^[A-Z0-9]+$/i.test(ctx.args[0])) {
      const ok = await deleteOwnStatus(ctx.sock, ctx.args[0]);
      return ctx.reply(ok ? '🗑️ ' + sc('status deleted') + ': ' + ctx.args[0] : '⚠️ ' + sc('could not delete that status'));
    }
    // .delgstatus all  -> wipe every own status
    if ((ctx.args[0] || '').toLowerCase() === 'all') {
      const ids = status.all();
      if (!ids.length) return ctx.reply('ℹ️ ' + sc('no own statuses to delete'));
      let ok = 0;
      for (const id of ids) { if (await deleteOwnStatus(ctx.sock, id)) ok++; }
      return ctx.reply('🗑️ ' + sc('deleted') + ' ' + ok + '/' + ids.length + ' ' + sc('statuses'));
    }

    const q = ctxOf(ctx.msg);
    if (!q || !q.stanzaId) {
      return ctx.reply('💡 ' + sc('reply to a status with') + ' ' + ctx.prefix + 'delgstatus\n' +
        '♡ ' + ctx.prefix + 'delgstatus all — ' + sc('delete every own status') + '\n' +
        '♡ ' + ctx.prefix + 'delgstatus <id> — ' + sc('delete one status by id'));
    }

    // 1) if the replied id is one of the bot's own statuses -> delete the ORIGINAL
    //    status from status@broadcast (reply to a status-reply in the bot's DM and
    //    the real status is wiped — "নিখুত বাবে ডিলিট").
    if (status.all().includes(q.stanzaId)) {
      const ok = await deleteOwnStatus(ctx.sock, q.stanzaId);
      if (ok) return ctx.reply('🗑️ ' + sc('original status deleted properly'));
      return ctx.reply('⚠️ ' + sc('could not delete that status'));
    }

    // 2) group context: delete the replied group message (bot must be admin for others')
    if (ctx.isGroup) {
      try {
        groups.invalidate(ctx.jid);
        const md = await groups.meta(ctx.sock, ctx.jid);
        const botIds = groups.botIds(ctx.sock).map(user);
        const author = q.participant || q.remoteJid || '';
        const mine = botIds.includes(user(author));
        if (!mine && !(md && groups.botAdmin(ctx.sock, md.participants))) {
          return ctx.reply('⚠️ ' + sc('bot must be a group admin to delete this'));
        }
        const key = { remoteJid: ctx.jid, fromMe: mine, id: q.stanzaId };
        if (!mine) key.participant = q.participant;
        await ctx.sock.sendMessage(ctx.jid, { delete: key });
        return ctx.reply('🗑️ ' + sc('delete request sent for that message'));
      } catch (e) {
        return ctx.reply('⚠️ ' + sc('could not delete that message'));
      }
    }

    // 3) DM context: delete the replied message in the private chat
    try {
      const key = { remoteJid: ctx.jid, fromMe: true, id: q.stanzaId };
      await ctx.sock.sendMessage(ctx.jid, { delete: key });
      return ctx.reply('🗑️ ' + sc('message deleted'));
    } catch (_) {
      return ctx.reply('⚠️ ' + sc('could not delete that message'));
    }
  }
};
