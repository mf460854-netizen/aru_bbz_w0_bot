// .setintro — owners only. Everything about .intro can be changed:
//   .setintro <text...>              new intro text (multi-line is fine)
//   reply to a TEXT with .setintro   that text becomes the intro
//   reply to / send a PHOTO  + .setintro    new intro picture      (a caption after the command also sets the text)
//   reply to / send a VIDEO  + .setintro    new intro video  (replaces the picture)
//   reply to a VOICE NOTE / audio + .setintro   a voice note is sent after the intro
//   .setintro delpic | delvideo | delaudio     remove that part     ·   .setintro reset   back to the default
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const custom = require('../lib/custom');
const media = require('../lib/media');
const { contextInfo, unwrap } = require('../lib/message');

module.exports = {
  name: 'setintro',
  alias: ['introset', 'changeintro'],
  category: 'system',
  description: 'owner: change the .intro text / photo / video / voice note',
  run: async (ctx) => {
    if (!perm.owner(ctx)) return;
    const word = String(ctx.args[0] || '').toLowerCase();
    const done = [];

    if (word === 'reset') { custom.resetIntro('_global'); return ctx.send({ text: theme.box('♻️ ɪɴᴛʀᴏ ʀᴇsᴇᴛ', ['ᴅᴇғᴀᴜʟᴛ ɪɴᴛʀᴏ ғɪʀᴇ ᴇsᴇᴄʜᴇ ✅']) }); }
    const del = { delpic: 'image', delphoto: 'image', delimage: 'image', delvideo: 'video', delaudio: 'audio', delvoice: 'audio' }[word];
    if (del) { custom.delIntroMedia('_global', del); return ctx.send({ text: theme.box('🗑 ɪɴᴛʀᴏ', [`${del} ʀᴇᴍᴏᴠᴇᴅ ✅`]) }); }

    // media: in this message, or in the one replied to
    let file = await media.fromMessage(ctx.msg.message);
    if (!file) file = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (file && ['image', 'video', 'audio'].includes(file.type)) {
      custom.setIntroMedia('_global', file.type, file.buffer);
      if (file.type === 'video') custom.delIntroMedia('_global', 'image'); // a video replaces the picture
      done.push(file.type === 'image' ? '🖼️ picture' : file.type === 'video' ? '🎬 video' : '🎙️ voice note');
    }

    // text: after the command, else the replied text message
    let text = (ctx.raw || '').trim();
    if (!text) {
      const q = (contextInfo(unwrap(ctx.msg.message)) || {}).quotedMessage;
      const m = q ? unwrap(q) : {};
      text = (m.conversation || (m.extendedTextMessage && m.extendedTextMessage.text) || '').trim();
    }
    if (text) { custom.setIntroText('_global', text); done.push('📝 text'); }

    if (!done.length) {
      return ctx.send({ text: theme.box('🎀 sᴇᴛ ɪɴᴛʀᴏ', [
        `${ctx.prefix}setintro <ᴛᴇxᴛ>`,
        'ʀᴇᴘʟʏ ᴘʜᴏᴛᴏ / ᴠɪᴅᴇᴏ / ᴠᴏɪᴄᴇ + ' + ctx.prefix + 'setintro',
        `${ctx.prefix}setintro delpic / delvideo / delaudio`,
        `${ctx.prefix}setintro reset`]) });
    }
    return ctx.send({ text: theme.box('✅ ɪɴᴛʀᴏ ᴜᴘᴅᴀᴛᴇᴅ', [`sᴇᴛ : ${done.join(' · ')}`, '', `${ctx.prefix}intro ʟɪᴋʜᴇ ᴅᴇᴋʜᴏ! 😎`]) });
  }
};
