// .namaz — toggle for prayer time:
//   group currently OPEN   -> mutes it, sends the mosque picture + "namaz time, come pray" call
//   group currently MUTED  -> unmutes it, sends a "namaz time is over" note
const path = require('path');
const fs = require('fs');
const perm = require('../lib/perm');
const groups = require('../lib/group');
const theme = require('../lib/theme');

const CALL = [
  ['নামাজের সময় হয়েছে! 🕌', 'সববাই নামাজ পড়ে নিন, গ্রুপ আপাতত বন্ধ থাকবে।', 'আল্লাহু আকবার! 🤲'],
  ['আসসালামু আলাইকুম! নামাজের ডাক এসেছে 🕌', 'সময়মতো নামাজটা পড়ে নিন সবাই।', 'নামাজ শেষে গ্রুপ আবার খুলে যাবে ইনশাআল্লাহ।']
];
const DONE = [
  ['নামাজের সময় শেষ হয়েছে ✅', 'গ্রুপ আবার খোলা হলো, কথা বলতে পারবেন 🗣️', 'আল্লাহ সবার নামাজ কবুল করুন 🤲'],
  ['নামাজ শেষ! গ্রুপ আনমিউট করা হলো 🔓', 'ভালো থাকুন সবাই।', '🤲 আমিন']
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

module.exports = {
  name: 'namaz',
  alias: ['prayertoggle', 'salahtime'],
  category: 'islamic',
  description: 'toggle prayer-time mute/unmute with a note',
  run: async (ctx) => {
    if (!perm.group(ctx)) return;
    if (!(await perm.admin(ctx)) && !ctx.isOwner) return;
    const md = await perm.metaOf(ctx);
    if (!md) return ctx.reply('⚠️ could not read group info');
    const muted = Boolean(md.announce);
    try { await ctx.sock.groupSettingUpdate(ctx.jid, muted ? 'not_announcement' : 'announcement'); }
    catch (e) { return ctx.send({ text: theme.denyCard('botAdmin', ctx.sender), mentions: [ctx.sender] }); }
    groups.invalidate(ctx.jid);

    if (muted) {
      return ctx.send({ text: theme.box('✅ ɴᴀᴍᴀᴢ ᴅᴏɴᴇ', pick(DONE)) });
    }
    const img = path.join(__dirname, '..', 'assets', 'namaz-mosque.jpg');
    const caption = theme.box('🕌 ɴᴀᴍᴀᴢ ᴛɪᴍᴇ', pick(CALL));
    try {
      return await ctx.sock.sendMessage(ctx.jid, { image: fs.readFileSync(img), caption }, { quoted: ctx.msg });
    } catch (_) {
      return ctx.send({ text: caption }); // picture failed -> same note as text
    }
  }
};
