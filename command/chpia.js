// .chpia — "lurker" call-out for the whole group
const perm = require('../lib/perm');
const ar = require('../lib/autoreply');

module.exports = {
  name: 'chpia',
  alias: ['chipa', 'cheepa', 'chipay'],
  category: 'fun',
  description: 'call the lurkers out of hiding',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    const md = await perm.metaOf(ctx);
    const name = md && md.subject ? md.subject : 'ɢʀᴏᴜᴘ';
    ctx.sock.sendMessage(ctx.jid, { react: { text: '🙈', key: ctx.msg.key } }).catch(() => {});
    return ctx.send({ text: ar.chpiaText(name) });
  }
};
