const perm = require('../lib/perm');
const { sc } = require('../lib/util');
const status = require('../lib/status');
const { unwrap, contextInfo } = require('../lib/message');

// delete one own status by id (status@broadcast, fromMe)
const deleteOne = async (sock, id) => {
  try {
    await sock.sendMessage('status@broadcast', { delete: { remoteJid: 'status@broadcast', fromMe: true, id } });
    status.remove(id);
    return true;
  } catch (_) { return false; }
};

const ctxOf = (msg) => {
  const m = msg && msg.message;
  if (!m) return null;
  for (const k of Object.keys(m)) {
    const ci = m[k] && typeof m[k] === 'object' && m[k].contextInfo;
    if (ci && ci.quotedMessage) return ci;
  }
  return null;
};

module.exports = {
  name: 'delstatus',
  category: 'status',
  description: 'delete an own status (reply to it) or all',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;

    const q = ctxOf(ctx.msg);
    // reply to a status reply -> delete the ORIGINAL status by its id
    if (q && q.stanzaId && status.all().includes(q.stanzaId)) {
      const ok = await deleteOne(ctx.sock, q.stanzaId);
      return ctx.reply(ok ? '🗑️ ' + sc('original status deleted properly') : '⚠️ ' + sc('could not delete that status'));
    }
    // .delstatus <id> -> delete one by id
    if (ctx.args[0] && /^[A-Z0-9]+$/i.test(ctx.args[0])) {
      const ok = await deleteOne(ctx.sock, ctx.args[0]);
      return ctx.reply(ok ? '🗑️ ' + sc('status deleted') + ': ' + ctx.args[0] : '⚠️ ' + sc('could not delete that status'));
    }
    // no reply -> wipe every own status
    const ids = status.all();
    if (!ids.length) return ctx.reply('ℹ️ ' + sc('no own statuses to delete') + '\n♡ ' + sc('reply to a status with') + ' ' + ctx.prefix + 'delstatus');
    let ok = 0;
    for (const id of ids) { if (await deleteOne(ctx.sock, id)) ok++; }
    return ctx.reply('🗑️ ' + sc('deleted') + ' ' + ok + '/' + ids.length + ' ' + sc('statuses'));
  }
};
