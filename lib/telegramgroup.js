// Telegram GROUP features for the customize bot's own group (the "pair / support" group): welcome card + antilink.
// Independent of the private owner panel above — any group the bot is added to gets these automatically.
const settings = require('./settings');
const KEY = (id) => `tg:${id}`;
const cfg = (chatId) => settings.get(KEY(chatId), { welcome: true, antilink: true, warns: {} });
const save = (chatId, c) => settings.set(KEY(chatId), c);

const LINK_RE = /(https?:\/\/|t\.me\/|wa\.me\/|chat\.whatsapp\.com\/|www\.)[^\s]+/i;

const photoOf = async (bot, userId) => {
  try {
    const p = await bot.telegram.getUserProfilePhotos(userId, 0, 1);
    if (!p.total_count) return null;
    const fileId = p.photos[0][p.photos[0].length - 1].file_id;
    const link = await bot.telegram.getFileLink(fileId);
    const axios = require('axios');
    const r = await axios.get(link.href || String(link), { responseType: 'arraybuffer', timeout: 15000 });
    return Buffer.from(r.data);
  } catch (_) { return null; }
};

const isAdmin = async (bot, chatId, userId) => {
  try { const m = await bot.telegram.getChatMember(chatId, userId); return ['administrator', 'creator'].includes(m.status); } catch (_) { return false; }
};

const welcomeNew = async (bot, ctx, member) => {
  if (!cfg(ctx.chat.id).welcome) return;
  try {
    const { makeCard } = require('./welcomecard');
    const count = await bot.telegram.getChatMembersCount(ctx.chat.id).catch(() => 0);
    const name = member.username ? '@' + member.username : [member.first_name, member.last_name].filter(Boolean).join(' ') || 'New member';
    const botName = require('./custom').botName();
    const avatar = await photoOf(bot, member.id);
    const card = await makeCard({ id: String(member.id), botName, count, avatar, style: 'gold' });
    await bot.telegram.sendPhoto(ctx.chat.id, { source: card }, { caption: `🎉 Welcome, ${name}!\nGroup: ${ctx.chat.title || ''}\nMembers: ${count}` });
  } catch (e) { console.error('[tg welcome]', e.message); try { await ctx.reply(`🎉 Welcome ${member.first_name || 'there'}!`); } catch (_) {} }
};

const checkAntilink = async (bot, ctx) => {
  const c = cfg(ctx.chat.id); if (!c.antilink) return false;
  const text = (ctx.message && (ctx.message.text || ctx.message.caption)) || '';
  if (!LINK_RE.test(text)) return false;
  if (await isAdmin(bot, ctx.chat.id, ctx.from.id)) return false;
  try { await bot.telegram.deleteMessage(ctx.chat.id, ctx.message.message_id); } catch (_) {}
  const n = (c.warns[ctx.from.id] = (c.warns[ctx.from.id] || 0) + 1); save(ctx.chat.id, c);
  const name = ctx.from.username ? '@' + ctx.from.username : ctx.from.first_name;
  try {
    if (n >= 3) { await bot.telegram.banChatMember(ctx.chat.id, ctx.from.id); await bot.telegram.unbanChatMember(ctx.chat.id, ctx.from.id); await ctx.reply(`⛔ ${name} removed — links are not allowed here (3 warnings).`); c.warns[ctx.from.id] = 0; save(ctx.chat.id, c); }
    else await ctx.reply(`🔗 ${name}, links are not allowed here. Warning ${n}/3.`);
  } catch (_) {}
  return true;
};

// attaches to the bot BEFORE the private-only owner gate, so group chats never reach it
const attach = (bot) => {
  bot.command(['antilink', 'welcome'], async (ctx) => {
    if (!ctx.chat || ctx.chat.type === 'private') return;
    if (!(await isAdmin(bot, ctx.chat.id, ctx.from.id))) return ctx.reply('⛔ group admins only').catch(() => {});
    const key = ctx.message.text.replace('/', '').split('@')[0].split(' ')[0];
    const arg = (ctx.message.text.split(' ')[1] || '').toLowerCase();
    if (!['on', 'off'].includes(arg)) return ctx.reply(`Usage: /${key} on | off`).catch(() => {});
    const c = setOn(ctx.chat.id, key, arg === 'on');
    return ctx.reply(`✅ ${key} is now ${c[key] ? 'ON' : 'OFF'} in this group`).catch(() => {});
  });
  bot.use(async (ctx, next) => {
    if (!ctx.chat || ctx.chat.type === 'private') return next();
    try {
      if (ctx.message && ctx.message.new_chat_members) { for (const m of ctx.message.new_chat_members) if (!m.is_bot) await welcomeNew(bot, ctx, m); return; }
      if (ctx.message && (ctx.message.text || ctx.message.caption)) { if (await checkAntilink(bot, ctx)) return; }
    } catch (e) { console.error('[telegramgroup]', e.message); }
    // group chats never fall through to the private owner-panel gate
  });
};
const setOn = (chatId, key, on) => { const c = cfg(chatId); c[key] = Boolean(on); save(chatId, c); return c; };
module.exports = { attach, cfg, setOn };
