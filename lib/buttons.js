// Classic quick-reply buttons (buttonsMessage) — the layout that shows the buttons side by side.
// ONE message: media (image / gif-video) + text + footer + buttons.

const BIZ_NODE = {
  tag: 'biz',
  attrs: {},
  content: [
    {
      tag: 'interactive',
      attrs: { type: 'native_flow', v: '1' },
      content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
    }
  ]
};

// turn a quoted message (real or the fake reply card) into contextInfo fields
const quoteInfo = (quoted, sock) => {
  if (!quoted?.message || !quoted?.key) return {};
  return {
    stanzaId: quoted.key.id || `3EB0${Math.random().toString(16).slice(2, 14).toUpperCase()}`,
    participant: quoted.key.participant || quoted.key.remoteJid,
    quotedMessage: quoted.message,
    remoteJid: quoted.key.remoteJid
  };
};

// prepared (uploaded) gif videos are reused for a while so .menu stays fast
const mediaCache = new Map();
const MEDIA_TTL = 20 * 60 * 1000;

const mediaurl = require('./mediaurl');
const send = async (sock, jid, { image, video, caption, footer, buttons, contextInfo, thumbnail, width, height }, quoted) => {
  const mod = await import('@whiskeysockets/baileys');
  const baileys = { ...(mod.default || {}), ...mod };
  const { prepareWAMessageMedia } = baileys;

  const buttonsMessage = {
    contentText: caption,
    footerText: footer || '',
    buttons: buttons.map((b) => ({ buttonId: b.id, buttonText: { displayText: b.text }, type: 1 })),
    contextInfo: { ...(contextInfo || {}), ...quoteInfo(quoted, sock) },
    headerType: 1 // text only
  };

  if (video) {
    const cacheKey = `${sock.user?.id || ''}|${video}`;
    let videoMessage;
    const hit = mediaCache.get(cacheKey);
    if (hit && Date.now() - hit.at < MEDIA_TTL) {
      videoMessage = hit.videoMessage;
    } else {
      // download the mp4 and upload the bytes with gifPlayback, exactly like a normal gif send
      const buffer = await mediaurl.loadBuffer(video, 'video');
      const media = await prepareWAMessageMedia(
        { video: buffer, gifPlayback: true, mimetype: 'video/mp4' },
        { upload: sock.waUploadToServer }
      );
      videoMessage = media.videoMessage;
      mediaCache.set(cacheKey, { at: Date.now(), videoMessage });
    }
    // gifPlayback = auto-play + loop without sound controls. (no gifAttribution: that marks it as a GIPHY gif)
    videoMessage = { ...videoMessage, gifPlayback: true, mimetype: 'video/mp4' };
    delete videoMessage.gifAttribution;
    // optional preview size / thumbnail (only when explicitly passed)
    if (thumbnail && thumbnail.length) videoMessage.jpegThumbnail = thumbnail;
    if (width) videoMessage.width = width;
    if (height) videoMessage.height = height;
    buttonsMessage.videoMessage = videoMessage;
    buttonsMessage.headerType = 5;
  } else if (image) {
    const media = await prepareWAMessageMedia({ image: { url: image } }, { upload: sock.waUploadToServer });
    buttonsMessage.imageMessage = media.imageMessage;
    buttonsMessage.headerType = 4;
  }

  const messageId = baileys.generateMessageIDV2
    ? baileys.generateMessageIDV2(sock.user?.id)
    : baileys.generateMessageID();

  await sock.relayMessage(jid, { buttonsMessage }, { messageId, additionalNodes: [BIZ_NODE] });
  return messageId;
};

// button taps arrive as different message types depending on the button kind
const selectedId = (m) => {
  try {
    const params = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (params) return JSON.parse(params).id || '';
  } catch (_) {}
  return (
    m.buttonsResponseMessage?.selectedButtonId ||
    m.templateButtonReplyMessage?.selectedId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  );
};

// Exact JUBAYET-BOT layout: location-style header (image thumbnail) + text + footer + buttons.
// This is the variant that WhatsApp draws as two buttons side by side under the message.
const sendLocation = async (sock, jid, { title, address, thumbnail, caption, footer, buttons, mentions }) => {
  const baileys = await import('@whiskeysockets/baileys');
  const gen = baileys.generateMessageIDV2 || baileys.default?.generateMessageIDV2;
  const genOld = baileys.generateMessageID || baileys.default?.generateMessageID;
  const messageId = gen ? gen(sock.user?.id) : genOld();

  await sock.relayMessage(
    jid,
    {
      buttonsMessage: {
        buttons: buttons.map((b) => ({ buttonId: b.id, buttonText: { displayText: b.text }, type: 1 })),
        contentText: caption,
        footerText: footer || '',
        contextInfo: { mentionedJid: mentions || [], groupMentions: [], statusAttributions: [] },
        headerType: 6,
        locationMessage: {
          degreesLatitude: 0,
          degreesLongitude: 0,
          name: title || '',
          address: address || '',
          jpegThumbnail: thumbnail || Buffer.alloc(0)
        },
        viewOnce: true
      }
    },
    { messageId, additionalNodes: [BIZ_NODE] }
  );
  return messageId;
};

// gif-header + ONE quick-reply button, as an interactiveMessage (native flow).
// Experimental layout: WhatsApp may auto-play the header gif here (it does not in a classic buttonsMessage).
const sendNative = async (sock, jid, { video, caption, footer, buttons, contextInfo }, quoted) => {
  const mod = await import('@whiskeysockets/baileys');
  const baileys = { ...(mod.default || {}), ...mod };
  const { prepareWAMessageMedia, generateWAMessageFromContent, proto } = baileys;

  const cacheKey = `native|${sock.user?.id || ''}|${video}`;
  let videoMessage;
  const hit = mediaCache.get(cacheKey);
  if (hit && Date.now() - hit.at < MEDIA_TTL) {
    videoMessage = hit.videoMessage;
  } else {
    const buffer = await mediaurl.loadBuffer(video, 'video');
    const media = await prepareWAMessageMedia(
      { video: buffer, gifPlayback: true, mimetype: 'video/mp4' },
      { upload: sock.waUploadToServer }
    );
    videoMessage = media.videoMessage;
    mediaCache.set(cacheKey, { at: Date.now(), videoMessage });
  }
  videoMessage = { ...videoMessage, gifPlayback: true, mimetype: 'video/mp4' };
  delete videoMessage.gifAttribution;

  const interactiveMessage = proto.Message.InteractiveMessage.create({
    body: { text: caption },
    footer: { text: footer || '' },
    header: { hasMediaAttachment: true, videoMessage },
    contextInfo: { ...(contextInfo || {}), ...quoteInfo(quoted, sock) },
    nativeFlowMessage: {
      buttons: buttons.map((b) => ({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id })
      }))
    }
  });

  const msg = generateWAMessageFromContent(
    jid,
    {
      viewOnceMessage: {
        message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          interactiveMessage
        }
      }
    },
    { userJid: sock.user?.id }
  );
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: [BIZ_NODE] });
  return msg.key.id;
};

// picture header + a LIST button (single_select) + quick-reply buttons, as one interactiveMessage.
// sections: [{ title, rows: [{ id, title, description }] }]   quick: [{ id, text }]
const sendList = async (sock, jid, { image, caption, footer, listTitle, sections, quick = [], contextInfo }, quoted) => {
  const mod = await import('@whiskeysockets/baileys');
  const baileys = { ...(mod.default || {}), ...mod };
  const { prepareWAMessageMedia, generateWAMessageFromContent, proto } = baileys;
  let header = { hasMediaAttachment: false };
  if (image) {
    const cacheKey = `list|${sock.user?.id || ''}|${image}`;
    let imageMessage;
    const hit = mediaCache.get(cacheKey);
    if (hit && Date.now() - hit.at < MEDIA_TTL) imageMessage = hit.imageMessage;
    else {
      const buffer = await mediaurl.loadBuffer(image, 'image');
      imageMessage = (await prepareWAMessageMedia({ image: buffer }, { upload: sock.waUploadToServer })).imageMessage;
      mediaCache.set(cacheKey, { at: Date.now(), imageMessage });
    }
    header = { hasMediaAttachment: true, imageMessage };
  }
  const nativeButtons = [
    { name: 'single_select', buttonParamsJson: JSON.stringify({ title: listTitle || 'Select', sections }) },
    ...quick.map((b) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id }) }))
  ];
  const interactiveMessage = proto.Message.InteractiveMessage.create({
    body: { text: caption },
    footer: { text: footer || '' },
    header,
    contextInfo: { ...(contextInfo || {}), ...quoteInfo(quoted, sock) },
    nativeFlowMessage: { buttons: nativeButtons }
  });
  const msg = generateWAMessageFromContent(jid, { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage } } }, { userJid: sock.user?.id });
  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: [BIZ_NODE] });
  return msg.key.id;
};

module.exports = { send, sendLocation, sendNative, sendList, selectedId };
