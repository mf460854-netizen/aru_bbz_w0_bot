// .songmode voice|audio|doc (owner) — how .play / .song / .ytmp3 deliver songs
const theme = require('../lib/theme');
const settings = require('../lib/settings');
const { sc } = require('../lib/util');
module.exports = {
  name: 'songmode',
  alias: ['songtype'],
  category: 'owner',
  description: 'songs as voice / audio / file (owner)',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const m = (ctx.args[0] || '').toLowerCase();
    if (!['voice', 'audio', 'doc'].includes(m)) return ctx.send({ text: theme.box('🎶 ' + sc('song mode'), [sc('now') + ': ' + settings.get('songmode', 'voice'), '', ctx.prefix + 'songmode voice  ' + sc('forwarded voice message (everyone can play)'), ctx.prefix + 'songmode audio  ' + sc('audio player'), ctx.prefix + 'songmode doc    ' + sc('file')]) });
    settings.set('songmode', m);
    return ctx.reply('✅ ' + sc('song mode') + ' : ' + m);
  }
};
