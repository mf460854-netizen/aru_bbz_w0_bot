const config = require('../config');
const buttons = require('../lib/buttons');
const thumb = require('../lib/thumb');
const { menuCaption, menuButtons } = require('../lib/design');
const { sendGif } = require('../lib/gif');
const { quote } = require('../lib/reply');
const custom = require('../lib/custom');

module.exports = {
  name: 'menu3',
  alias: ['normalmenu', 'classicmenu'],
  category: 'system',
  description: 'show the bot menu',
  run: async (ctx) => {
    const { sock, jid, send, sender, msg, sessionId } = ctx;
    await require('../lib/mediaurl').ready();
    const caption = menuCaption(sender, sessionId);
    const name = custom.botName(sessionId);
    // the user's own menu image (set with .customize) replaces the env gif / image
    const own = custom.menuImage(sessionId);
    const mentions = [sender];
    // MENU_IMAGE_URL, or the connect image when it is not set
    const image = config.media.menuImage || config.media.connectImage;

    // MENU_GIF_URL (mp4) -> ONE message: auto-playing gif + menu + 2 buttons.
    if (config.media.menuGif && !own) {
      // 1) gif header + ONE button (interactive layout) — set MENU_STYLE=classic in .env to skip this
      if (String(process.env.MENU_STYLE || 'native').toLowerCase() !== 'classic') {
        try {
          return await buttons.sendNative(sock, jid, {
            video: config.media.menuGif,
            caption,
            footer: name,
            buttons: menuButtons().slice(0, 1),
            contextInfo: { mentionedJid: mentions }
          }, quote(msg, sessionId));
        } catch (error) {
          console.error('[menu native gif]', error.message);
        }
      }
      // 2) classic video + 2 buttons
      try {
        return await buttons.send(sock, jid, {
          video: config.media.menuGif,
          caption,
          footer: name,
          buttons: menuButtons(),
          contextInfo: { mentionedJid: mentions },
          // preview size only if you set it in .env (a forced size can stretch the gif)
          width: Number(process.env.MENU_GIF_WIDTH) || undefined,
          height: Number(process.env.MENU_GIF_HEIGHT) || undefined
        });
      } catch (error) {
        console.error('[menu buttons gif]', error.message);
      }
      // buttons wrap failed — still send the menu as a real auto-playing gif
      try {
        return await sendGif(sock, jid, { caption, mentions, quoted: quote(msg, sessionId) });
      } catch (error) {
        console.error('[menu gif]', error.message); // falls back to the picture menu below
      }
    }

    // ONE message, same layout as the connect message: image + menu + 2 buttons side by side
    try {
      return await buttons.sendLocation(sock, jid, {
        title: name,
        address: `${config.prefix}menu`,
        thumbnail: own ? await thumb.fromBuffer(own) : await thumb.make(image),
        caption,
        footer: name,
        buttons: menuButtons(),
        mentions
      });
    } catch (error) {
      console.error('[menu]', error.message);
    }
    return send({ text: caption, mentions });
  }
};
