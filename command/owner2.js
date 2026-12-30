// auto-added web view: .owner2 — owners as a web-view (tap to copy numbers)
const fs = require('fs');
const path = require('path');
const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const config = require('../config');
const B = (c) => ({ label: config.prefix + c, copy: config.prefix + c });
const FIRST_OWNER_DP = path.join(__dirname, '..', 'assets', 'owner-master-card.jpg');
let firstOwnerData = '';
try { firstOwnerData = 'data:image/jpeg;base64,' + fs.readFileSync(FIRST_OWNER_DP).toString('base64'); } catch (_) {}
const withTimeout = (promise, ms = 1800) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(''), ms))]);

const avatarOf = async (ctx, number, index) => {
  if (index === 0 && firstOwnerData) return firstOwnerData;
  try { return await withTimeout(ctx.sock.profilePictureUrl(number + '@s.whatsapp.net', 'image')); } catch (_) { return ''; }
};

module.exports = {
  name: 'owner2',
  alias: ['ownersweb','webowner'],
  category: 'info',
  description: 'owners as a web-view (tap to copy numbers)',
  run: async (ctx) => {
    try {
  const name = webcmd.botName(ctx);
  const owners = await Promise.all(config.owners.map(async (o, i) => ({ ...o, avatar: await avatarOf(ctx, o.number, i) })));
  const page = () => pages.ownerPage({ botName: name, owners,
    buttons: [...config.owners.slice(0, 3).map((o) => ({ label: '📋 +' + o.number.slice(-6), copy: '+' + o.number })), B('menu2'), B('report')] });
  return webcmd.reply(ctx, page, '👑 ᴏᴡɴᴇʀs', config.owners.map((o) => o.name + ' — +' + o.number));
    } catch (e) {
      console.error('[owner2]', e.message);
      return ctx.reply('❌ ' + String(e.message).slice(0, 100));
    }
  }
};
