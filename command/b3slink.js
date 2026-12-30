// .b3s <count> <link> <groupjid>
// Sends up to 100 messages to the group, each carrying a "Join" URL button whose
// link is HIDDEN (only the button label is visible — nobody can copy the raw link).
// Uses the same native-flow interactiveMessage format as lib/buttons.js sendNative
// (proto.Message.InteractiveMessage.create + generateWAMessageFromContent + cta_url),
// which is the only form WhatsApp actually renders. Owner only. Background loop.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const safeReply = (ctx, text) => {
  try { const r = ctx.reply(text); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {}
};

const BIZ_NODE = { tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: undefined }] };

// build one native-flow message with a single cta_url "Join" button
const joinMessage = async (sock, gid, link, label) => {
  const mod = await import('@whiskeysockets/baileys');
  const baileys = { ...(mod.default || {}), ...mod };
  const { generateWAMessageFromContent, proto } = baileys;
  const interactiveMessage = proto.Message.InteractiveMessage.create({
    body: { text: '✨ Join our community!' },
    footer: { text: 'ᴛᴀᴘ ᴛʜᴇ ʙᴜᴛᴛᴏɴ ʙᴇʟᴏᴡ 👇' },
    nativeFlowMessage: {
      buttons: [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: label || '🟢 Join', url: link }) }]
    }
  });
  return generateWAMessageFromContent(
    gid,
    { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage } } },
    { userJid: sock.user && sock.user.id }
  );
};

module.exports = {
  name: 'b3slink',
  alias: ['b3s'],
  category: 'group',
  description: 'send up to 100 hidden-link Join buttons to a group',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const [countArg, link, gid] = ctx.args;
    const count = Math.min(Math.max(parseInt(countArg, 10) || 1, 1), 100);
    if (!link || !/^https?:\/\//i.test(link)) return ctx.reply('⚠️ .b3s <count≤100> <link> <groupjid>');
    if (!gid || !String(gid).endsWith('@g.us')) return ctx.reply('⚠️ .b3s <count≤100> <link> <groupjid>');

    ctx.reply(`🚀 sending ${count} Join button(s) to ${gid}...`);
    (async () => {
      let ok = 0, stopped = false;
      for (let i = 0; i < count; i++) {
        try {
          const msg = await joinMessage(ctx.sock, gid, link);
          await ctx.sock.relayMessage(gid, msg.message, { messageId: msg.key.id, additionalNodes: [BIZ_NODE] });
          ok++; await sleep(700);
        } catch (e) { safeReply(ctx, `⚠️ stopped at ${ok}: ${e.message}`); stopped = true; break; }
      }
      if (!stopped) safeReply(ctx, `✅ sent ${ok}/${count} Join button(s) to ${gid}`);
    })().catch((e) => safeReply(ctx, '⚠️ ' + e.message));
  }
};
