// .ytmp3 / .audio / .ytaudio <link or name> — YouTube -> mp3
const { handle } = require('../lib/ytsend');
module.exports = { name: 'ytmp3', alias: ['audio', 'ytaudio'], category: 'downloader', description: 'youtube to mp3', run: (ctx) => handle(ctx, 'audio') };
