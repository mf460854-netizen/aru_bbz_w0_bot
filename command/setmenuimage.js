const perm = require('../lib/perm');
const custom = require('../lib/custom');
const media = require('../lib/media');
const { sc } = require('../lib/util');

// .setmenuimage — asks for a picture (or use it on a picture / reply to a picture)
module.exports = {
  name: 'setmenuimage',
  category: 'system',
  description: 'set your own menu image',
  run: async (ctx) => {
    if (!perm.master(ctx)) return;

    let file = await media.fromMessage(ctx.msg.message);
    if (!file || file.type !== 'image') file = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (file && file.type === 'image') {
      custom.setMenuImage(ctx.sessionId, file.buffer);
      return ctx.reply(custom.texts.doneImage());
    }

    custom.ask(ctx, 'image');
    return ctx.reply(custom.texts.askImage());
  }
};
