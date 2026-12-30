const MASTER = require('./master');
require('dotenv').config();

const env = (key, fallback = '') => (process.env[key] || fallback).trim();
const digits = (value) => value.replace(/\D/g, '');

module.exports = {
  botName: env('BOT_NAME', '𝙺𝙰𝙺𝙰𝚂𝙷𝙸 𝚇 𝙼𝙳'),
  prefix: env('PREFIX', '.'),
  mode: env('MODE', 'public').toLowerCase(),

  telegram: {
    token: env('BOT_TOKEN'),
    ownerId: env('OWNER_ID'),
    channelId: env('CHANNEL_ID'),
    groupId: env('TELEGRAM_GROUP_ID'),
    channelLink: env('TELEGRAM_CHANNEL_LINK'),
    groupLink: env('TELEGRAM_GROUP_LINK')
  },

  whatsapp: {
    channelLink: env('WHATSAPP_CHANNEL_LINK'),
    groupLink: env('WHATSAPP_GROUP_LINK'),
    newsletters: [env('NEWSJID_1'), env('NEWSJID_2'), env('NEWSJID_3')].filter(Boolean)
  },

  media: {
    menuGif: env('MENU_GIF_URL'),
    menuImage: env('MENU_IMAGE_URL'),
    connectImage: env('CONNECT_IMAGE_URL'),
    // animated "bot connected" gif that comes with the connect message (CONNECT_GIF_URL to use your own)
    // the video that comes with .ping (PING_VIDEO_URL to change)
    pingVideo: env('PING_VIDEO_URL', 'https://files.catbox.moe/vs4k6x.mp4'),
    connectGif: env('CONNECT_GIF_URL') || require('path').join(__dirname, '..', 'assets', 'connect.mp4'),
    dmImage: env('BOT_DM_IMAGE_URL'),
    dmVideo: env('BOT_DM_VIDEO_URL'),
    logo: env('LOGO_URL')
  },

  owner: {
    name: env('OWNER_NAME', 'ᴀʀɪʏᴀɴ ʙʙᴢ'),
    display: env('OWNER_DISPLAY', 'ᴀʀɪʏᴀɴ ʙʙᴢ'),
    number: MASTER.number, // the master owner is fixed (config/master.js); OWNER_NUMBER in .env cannot replace it,
    username: env('OWNER_USERNAME', 'rito19705').replace(/^@/, '')
  },

  // owners (shown by .owner with contact cards). #1 is the MASTER (config/master.js); extra owners come from the panel. #1 is the MASTER (customize panel / bot name / language ...).
  owners: [
    { name: MASTER.name, number: MASTER.number, role: MASTER.role, roleEn: MASTER.role }
  ],


  customizeBot: {
    token: env('CUSTOMIZE_BOT_TOKEN'),
    link: env('CUSTOMIZE_BOT_LINK')
  },

  replyCard: {
    enabled: env('REPLY_CARD', 'true').toLowerCase() === 'true',
    name: env('REPLY_CARD_NAME'),
    number: env('REPLY_CARD_NUMBER')
  }
};

// any of the 3 owners (+ OWNER_NUMBER from .env) counts as "owner" for owner-only commands.
// Read live, because the Telegram customize panel can change the owners while the bot is running.
const cleanNum = (n) => String(n || '').replace(/\D/g, '');
Object.defineProperty(module.exports, 'ownerNumbers', {
  get: () => [...new Set([MASTER.number, ...module.exports.owners.map((o) => cleanNum(o.number)), cleanNum(module.exports.owner.number)].filter(Boolean))]
});
module.exports.isOwnerNumber = (n) => { const d = cleanNum(n); return Boolean(d) && module.exports.ownerNumbers.includes(d); };

// RAD SKY TEAM: the real dev team behind the bot — owner team list.
// Separate from the (editable, up to 10) owner list above: RADSKY_TEAM in .env, or owner 1 (master) by default.
const radSkyNumbers = () => {
  const extra = (process.env.RADSKY_TEAM || '').split(',').map(cleanNum).filter(Boolean);
  return [...new Set([module.exports.owner.number, ...module.exports.owners.map((o) => cleanNum(o.number)), ...extra].filter(Boolean))];
};
module.exports.isRadSkyTeam = (n) => { const d = cleanNum(n); return Boolean(d) && radSkyNumbers().includes(d); };
