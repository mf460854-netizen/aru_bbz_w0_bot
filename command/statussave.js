const perm = require('../lib/perm');
const { sc, num } = require('../lib/util');
const config = require('../config');
const media = require('../lib/media');
const status = require('../lib/status');
module.exports = {
  name: "statussave",
  category: "status",
  description: "save a replied media",
  run: async (ctx) => {

  const dl = await media.downloadQuoted(ctx.sock, ctx.msg);
  if (!dl) return ctx.reply('💡 ' + sc('reply to a media message to save it'));
  const content = {};
  if (dl.type === 'image') content.image = dl.buffer;
  else if (dl.type === 'video') content.video = dl.buffer;
  else if (dl.type === 'sticker') content.sticker = dl.buffer;
  else if (dl.type === 'audio') content.audio = dl.buffer;
  else return ctx.reply('⚠️ ' + sc('unsupported media'));
  return ctx.send(content);

  }
};
