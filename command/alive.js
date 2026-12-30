const { sc, runtime, num } = require('../lib/util');
const config = require('../config');
const { sendGif } = require('../lib/gif');
const custom = require('../lib/custom');
const theme = require('../lib/theme');

// .alive — answers as a REPLY with the same auto-playing GIF as the menu
module.exports = {
  name: 'alive',
  category: 'system',
  description: 'bot alive',
  run: async (ctx) => {
    const caption = theme.box('✨ ʙᴏᴛ ɪs ᴀʟɪᴠᴇ', [
      `ɴᴀᴍᴇ : ${custom.botName(ctx.sessionId)}`,
      `ᴜsᴇʀ : @${num(ctx.sender)}`,
      `ᴜᴘᴛɪᴍᴇ : ${runtime()}`,
      `ᴘʀᴇғɪx : ${config.prefix}`,
      `ᴍᴏᴅᴇ : ${sc(config.mode)}`,
      '',
      'ʙᴏᴛ ᴊɪʙᴏɴᴛᴏ ᴀᴄʜᴇ ʀᴇ! 😎',
      'ᴋᴀᴋᴀsʜɪ ɴᴇᴠᴇʀ sʟᴇᴇᴘs 🥷'
    ]);
    const mentions = [ctx.sender];
    if (config.media.menuGif) {
      try { return await sendGif(ctx.sock, ctx.jid, { caption, mentions, quoted: ctx.msg }); }
      catch (error) { console.error('[alive gif]', error.message); }
    }
    return ctx.sock.sendMessage(ctx.jid, { text: caption, mentions }, { quoted: ctx.msg });
  }
};
