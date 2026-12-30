const config = require('../config');
const custom = require('./custom');

// "reply card": every bot reply quotes a contact card instead of the user's own message.
// The card number / name come from the session's own .customize settings,
// or from REPLY_CARD_NUMBER / REPLY_CARD_NAME in .env when the session has not set any.
const quote = (fallback, sessionId) => {
  const own = sessionId ? custom.card(sessionId) : { number: '', name: '' };
  const enabled = sessionId ? custom.replyEnabled(sessionId) : config.replyCard.enabled;
  const phone = String(own.number || config.replyCard.number || '').replace(/\D/g, '');
  if (!enabled || !phone) return fallback;
  const label = own.name || config.replyCard.name || (sessionId ? custom.botName(sessionId) : config.botName);
  return {
    key: { fromMe: false, participant: `${phone}@s.whatsapp.net`, remoteJid: 'status@broadcast' },
    message: {
      contactMessage: {
        displayName: label,
        vcard: [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `N:;${label};;`,
          `FN:${label}`,
          `item1.TEL;waid=${phone}:${phone}`,
          'item1.X-ABLabel:WhatsApp',
          'END:VCARD'
        ].join('\n')
      }
    }
  };
};

const send = (sock, jid, content, original) => {
  const quoted = quote(original, sock.sessionId);
  return sock.sendMessage(jid, content, quoted ? { quoted } : {});
};

module.exports = { quote, send };
