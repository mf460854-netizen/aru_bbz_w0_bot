const WRAPPERS = [
  'ephemeralMessage',
  'viewOnceMessage',
  'viewOnceMessageV2',
  'viewOnceMessageV2Extension',
  'documentWithCaptionMessage',
  'editedMessage'
];

// peel every wrapper (ephemeral, view-once, edited ...) until the real content
const unwrap = (message) => {
  let m = message || {};
  for (let i = 0; i < 6; i++) {
    const key = WRAPPERS.find((k) => m[k]?.message);
    if (!key) break;
    m = m[key].message;
  }
  return m;
};

const isViewOnce = (message = {}) =>
  Boolean(
    message.viewOnceMessage ||
      message.viewOnceMessageV2 ||
      message.viewOnceMessageV2Extension ||
      unwrap(message).imageMessage?.viewOnce ||
      unwrap(message).videoMessage?.viewOnce ||
      unwrap(message).audioMessage?.viewOnce
  );

const extractText = (message) => {
  const m = unwrap(message);
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  );
};

const contextInfo = (m) => {
  for (const key of Object.keys(m || {})) {
    const info = m[key]?.contextInfo;
    if (info) return info;
  }
  return {};
};

const protocol = (message = {}) =>
  message.protocolMessage || message.editedMessage?.message?.protocolMessage || null;

module.exports = { unwrap, isViewOnce, extractText, contextInfo, protocol };
