// .ytmp4 / .video / .ytvideo <link or name> — YouTube -> mp4
const { handle } = require('../lib/ytsend');
module.exports = { name: 'ytmp4', alias: ['video', 'ytvideo'], category: 'downloader', description: 'youtube to mp4', run: (ctx) => handle(ctx, 'video') };
