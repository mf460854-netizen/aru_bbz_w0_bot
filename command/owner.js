// .owner — the 3 owners as a design card + real WhatsApp contact cards
// (the contact card gives the "Message" / "Call" / "Add" options on the owner's number)
const config = require('../config');
const { sc } = require('../lib/util');
const theme = require('../lib/theme');

const vcard = (o) => [
  'BEGIN:VCARD',
  'VERSION:3.0',
  `FN:${o.name}${o.role ? ' • ' + o.role : ''}`,
  `ORG:${require('../lib/custom').botName()};`,
  ...(o.role ? [`TITLE:${o.role}`] : []),
  `TEL;type=CELL;type=VOICE;waid=${o.number}:+${o.number}`,
  'END:VCARD'
].join('\n');

module.exports = {
  name: 'owner',
  alias: ['owners', 'creator', 'contact'],
  category: 'system',
  description: 'show the owners (contact cards)',
  run: async (ctx) => {
    const lines = [];
    config.owners.forEach((o, i) => {
      if (i) lines.push('');
      lines.push(`👑 ᴏᴡɴᴇʀ ${i + 1} : ${o.name} メ`, ...(o.role ? [`🎖️ ʀᴏʟᴇ : ${sc(o.role)}`] : []), `📞 ɴᴜᴍʙᴇʀ : +${o.number}`);
    });
    lines.push('', 'ᴏᴡɴᴇʀ ᴇʀ ᴋᴀᴄʜᴇ ᴊᴀʙᴀʀ ᴀɢᴇ ᴍᴇɴᴜ ᴅᴇᴋʜᴇ ɴᴇ! 😂');
    await ctx.send({ text: theme.box('👑 ᴏᴡɴᴇʀs', lines) });
    return ctx.sock.sendMessage(ctx.jid, {
      contacts: { displayName: 'Owners', contacts: config.owners.map((o) => ({ displayName: o.name, vcard: vcard(o) })) }
    }, { quoted: ctx.msg });
  }
};
