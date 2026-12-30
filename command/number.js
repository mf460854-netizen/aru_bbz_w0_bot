const perm = require('../lib/perm');
const { sc, num, runtime } = require('../lib/util');
const config = require('../config');
const store = require('../lib/store');
module.exports = {
  name: "number",
  category: "admin",
  description: "show numbers",
  run: async (ctx) => {

  const me = (ctx.sock.user && ctx.sock.user.id || '').split(':')[0];
  return ctx.reply('📱 ' + sc('bot') + ': ' + me + '\n👤 ' + sc('you') + ': ' + num(ctx.sender));

  }
};
