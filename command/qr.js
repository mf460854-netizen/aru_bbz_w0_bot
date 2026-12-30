const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
module.exports = {
  name: "qr",
  category: "utility",
  description: "generate qr code",
  run: async (ctx) => {

  const text = (ctx.raw || '').trim();
  if (!text) return ctx.reply('💡 .qr https://example.com');
  return ctx.send({ image: { url: 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' + encodeURIComponent(text) }, caption: 'QR: ' + text });

  }
};
