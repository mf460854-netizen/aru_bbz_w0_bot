const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "gif",
  category: "media",
  description: "video to gif",
  run: async (ctx) => {

  const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!dl || dl.type !== 'video') return ctx.reply('💡 ' + sc('reply to a video to send it as a gif'));
  return ctx.send({ video: dl.buffer, gifPlayback: true, caption: (ctx.raw || '') });

  }
};
