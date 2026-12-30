// In-chat WEB VIEW: WhatsApp renders an HTML page INSIDE the chat bubble (search box, buttons, tap-to-copy ...).
// Same envelope CODY uses: botForwardedMessage > richResponseMessage > unifiedResponse (FOAHtmlPrimitive).
// It only works when the installed WhatsApp library knows these protobuf fields, so support is checked first
// and every caller keeps its normal fallback.
const crypto = require('crypto');

let cached = null;
const lib = async () => { if (!cached) { const m = await import('@whiskeysockets/baileys'); cached = { ...(m.default || {}), ...m }; } return cached; };

let supportMemo = null;
const supported = async (sock) => {
  if (String(process.env.WEB_VIEW || 'on').toLowerCase() === 'off') return false;
  try { if (String(require('./settings').get('webview', 'on')).toLowerCase() === 'off') return false; } catch (_) {}
  if (typeof sock?.sendHtmlMessage === 'function') return true;
  if (supportMemo !== null) return supportMemo;
  try {
    const b = await lib();
    const m = b.proto.Message.fromObject({ botForwardedMessage: { message: { richResponseMessage: { messageType: 1 } } } });
    supportMemo = Boolean(m.botForwardedMessage && m.botForwardedMessage.message && m.botForwardedMessage.message.richResponseMessage);
  } catch (_) { supportMemo = false; }
  return supportMemo;
};

const send = async (sock, jid, html, quoted) => {
  if (typeof sock.sendHtmlMessage === 'function') return sock.sendHtmlMessage(jid, { html }, quoted ? { quoted } : {});
  const b = await lib();
  const payload = {
    botForwardedMessage: {
      message: {
        richResponseMessage: {
          messageType: 1,
          unifiedResponse: {
            data: Buffer.from(JSON.stringify({
              __typename: 'GenAIUnifiedResponse',
              response_id: crypto.randomUUID(),
              sections: [{ __typename: 'GenAIUnifiedResponseSection', view_model: { __typename: 'GenAISingleLayoutViewModel', primitive: { __typename: 'FOAHtmlPrimitiveDemoDONOTUSE', trusted_sources: [], payload: String(html).trim() } } }]
            })).toString('base64')
          },
          contextInfo: { isForwarded: true, forwardOrigin: 4 }
        }
      }
    }
  };
  const msg = b.generateWAMessageFromContent(jid, payload, {});
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
  return msg;
};

module.exports = { supported, send };
