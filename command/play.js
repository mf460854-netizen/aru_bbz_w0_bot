// .play / .song <name or link> — YouTube -> mp3 (many APIs raced at once, see lib/youtube.js)
const { handle } = require('../lib/ytsend');
module.exports = { name: 'play', alias: ['song'], category: 'downloader', description: 'play / download a song from youtube (mp3)', run: (ctx) => handle(ctx, 'audio') };
