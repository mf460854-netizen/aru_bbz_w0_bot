// Nexoracle + popcat stalker engine — one module, many aliases (keyless).
// .githubstalk <user> / .ipstalk <ip> / .tiktokstalk <user> / .tgstalk / .twitterstalk / .igstalk / .wastalk <url>
const { tr, react, sendImage } = require('../lib/shadow-util');
const KEY = 'free_key@maher_apis';
const enc = encodeURIComponent;
const pick = (o, ...k) => { for (const x of k) if (o && o[x] != null && o[x] !== '') return o[x]; return '-'; };

// api: 'nex' (stalking/<end>?apikey=&user=/q=) | 'popcat' | 'dct'
const STALK = {
  githubstalk: { api: 'nex', end: 'github-user', param: 'user' }, ghstalk: { api: 'nex', end: 'github-user', param: 'user' },
  ipstalk: { api: 'nex', end: 'ip', param: 'q' }, iplookup: { api: 'nex', end: 'ip', param: 'q' },
  tiktokstalk: { api: 'nex', end: 'tiktok-user2', param: 'user' }, ttstalk: { api: 'nex', end: 'tiktok-user2', param: 'user' },
  tgstalk: { api: 'nex', end: 'telegram-user', param: 'user' }, telegramstalk: { api: 'nex', end: 'telegram-user', param: 'user' }, telegramuserstalk: { api: 'nex', end: 'telegram-user', param: 'user' },
  tgchannelstalk: { api: 'nex', end: 'telegram-channel', param: 'q' }, telegramchannelstalk: { api: 'nex', end: 'telegram-channel', param: 'q' },
  tggroupstalk: { api: 'nex', end: 'telegram-group', param: 'q' }, telegramgroupstalk: { api: 'nex', end: 'telegram-group', param: 'q' },
  twitterstalk: { api: 'nex', end: 'twitter-user', param: 'user' }, xstalk: { api: 'nex', end: 'twitter-user', param: 'user' },
  igstalk: { api: 'popcat', end: 'instagram', param: 'user' }, instastalk: { api: 'popcat', end: 'instagram', param: 'user' },
  wastalk: { api: 'dct', end: 'stalk/wa', param: 'url' }
};

const fmt = (key, r) => {
  if (!r) return null;
  if (key.startsWith('github')) return { t: `👤 *${pick(r, 'login', 'name')}*\n\n📝 ${pick(r, 'bio')}\n⭐ Followers: ${pick(r, 'followers')}\n👤 Following: ${pick(r, 'following')}\n📦 Repos: ${pick(r, 'public_repos')}\n🔗 ${pick(r, 'html_url')}`, img: pick(r, 'avatar_url') };
  if (key.startsWith('ip')) return { t: `🌐 *${pick(r, 'ip', 'query')}*\n\n📍 ${pick(r, 'city')}, ${pick(r, 'region')}, ${pick(r, 'country')}\n🏷️ ${pick(r, 'org', 'isp')}\n🕐 ${pick(r, 'timezone')}` };
  if (key.startsWith('tiktok')) return { t: `🎵 *${pick(r, 'username', 'nickname')}*\n\n📝 ${pick(r, 'bio', 'description')}\n❤️ Followers: ${pick(r, 'followers')}\n👤 Following: ${pick(r, 'following')}\n🌟 Likes: ${pick(r, 'likes')}`, img: pick(r, 'avatar', 'profile_pic') };
  if (key.startsWith('twitter')) return { t: `🐦 *${pick(r, 'username', 'screen_name')}*\n\n📝 ${pick(r, 'bio', 'description')}\n👥 Followers: ${pick(r, 'followers')}\n🔗 ${pick(r, 'url')}`, img: pick(r, 'avatar', 'profile_image') };
  if (key.startsWith('ig')) return { t: `📸 *${pick(r, 'username')}*\n\n📝 ${pick(r, 'full_name', 'bio')}\n❤️ Followers: ${pick(r, 'followers', 'follower')}\n👤 Following: ${pick(r, 'following')}\n🖼️ Posts: ${pick(r, 'posts', 'edge_owner_to_timeline_media')}` };
  if (key.startsWith('wa')) return { t: `💬 *${pick(r, 'title', 'name')}*\n\n📝 ${pick(r, 'description', 'desc')}\n👥 Followers: ${pick(r, 'followers', 'subscribers')}` };
  // tg user/channel/group
  return { t: `📨 *${pick(r, 'username', 'title', 'name')}*\n\n📝 ${pick(r, 'bio', 'description', 'desc')}\n👥 Members: ${pick(r, 'members', 'subscribers', 'participant_count')}`, img: pick(r, 'avatar', 'photo', 'profile_pic') };
};

module.exports = {
  name: 'githubstalk',
  alias: Object.keys(STALK).filter((k) => k !== 'githubstalk'),
  category: 'stalker',
  description: 'social profile stalker (nexoracle/popcat keyless)',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    const st = STALK[key];
    if (!st) return ctx.reply('⚠️ ' + tr(ctx, 'unknown stalker'));
    const arg = (ctx.raw || '').trim();
    if (!arg) return ctx.reply('🔍 ' + tr(ctx, 'provide a target') + '\n♡ ' + ctx.prefix + key + ' <' + st.param + '>');
    await react(ctx, '⏳');
    let url;
    if (st.api === 'nex') url = 'https://api.nexoracle.com/stalking/' + st.end + '?apikey=' + KEY + '&' + st.param + '=' + enc(arg);
    else if (st.api === 'popcat') url = 'https://api.popcat.xyz/' + st.end + '?' + st.param + '=' + enc(arg);
    else url = 'https://apis.davidcyriltech.my.id/' + st.end + '?' + st.param + '=' + enc(arg);
    try {
      const r = await fetch(url); const d = await r.json();
      const res = d && (d.result || d.data || d);
      const out = fmt(key, res);
      if (!out) throw new Error('no data');
      if (out.img && /^https?:\/\//.test(out.img)) { try { await sendImage(ctx, out.img, out.t); await react(ctx, '✅'); return; } catch (_) {} }
      await ctx.reply(out.t); await react(ctx, '✅');
    } catch (e) { console.error('[' + key + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'stalk failed') + ': ' + e.message); }
  }
};
