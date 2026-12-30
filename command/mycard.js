// .mycard [age] — manual profile card; no AI involved.
const sharp = require('sharp');
const { num } = require('../lib/util');
const premium = require('../lib/premium');
const custom = require('../lib/custom');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const getAvatar = async (ctx) => {
  try {
    const url = await ctx.sock.profilePictureUrl(ctx.sender, 'image');
    const r = await fetch(url);
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch (_) { return null; }
};
const circle = async (buf, size) => {
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 4}" fill="white"/></svg>`);
  return sharp(buf).resize(size, size, { fit: 'cover', position: 'attention' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
};

module.exports = {
  name: 'mycard',
  alias: ['card', 'profilecard'],
  category: 'info',
  description: 'make your manual profile card',
  run: async (ctx) => {
    const age = (ctx.args[0] || '—').replace(/[^0-9—]/g, '').slice(0, 3) || '—';
    const number = num(ctx.sender);
    const name = ctx.msg.pushName || ctx.msg.verifiedBizName || ('+' + number);
    const until = premium.db().users[number] || 0;
    const isPremium = until > Date.now();
    let members = 'PRIVATE';
    if (ctx.isGroup) {
      try { members = String((await ctx.sock.groupMetadata(ctx.jid)).participants?.length || 0); } catch (_) { members = '—'; }
    }
    const bg = isPremium ? '#241505' : '#071d3d';
    const accent = isPremium ? '#fbbf24' : '#38bdf8';
    const avatar = await getAvatar(ctx);
    const layers = [];
    const svg = Buffer.from(`<svg width="1200" height="680" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${accent}" stop-opacity=".95"/><stop offset="1" stop-color="${isPremium ? '#92400e' : '#1d4ed8'}" stop-opacity=".8"/></linearGradient></defs>
      <rect width="1200" height="680" rx="48" fill="${bg}"/><rect x="10" y="10" width="1180" height="660" rx="42" fill="none" stroke="url(#g)" stroke-width="7"/>
      <circle cx="260" cy="280" r="202" fill="#000" fill-opacity=".25" stroke="${accent}" stroke-width="8"/>
      <text x="520" y="120" fill="${accent}" font-size="30" font-family="sans-serif" font-weight="700">${isPremium ? 'PREMIUM MEMBER' : 'KAKASHI X MEMBER'}</text>
      <text x="520" y="202" fill="white" font-size="48" font-family="sans-serif" font-weight="700">${esc(name).slice(0, 24)}</text>
      <text x="520" y="264" fill="#cbd5e1" font-size="30" font-family="sans-serif">+${esc(number)}</text>
      <line x1="520" y1="300" x2="1090" y2="300" stroke="${accent}" stroke-opacity=".55"/>
      <text x="520" y="370" fill="#cbd5e1" font-size="28" font-family="sans-serif">AGE</text><text x="690" y="370" fill="white" font-size="34" font-family="sans-serif" font-weight="700">${esc(age)}</text>
      <text x="520" y="430" fill="#cbd5e1" font-size="28" font-family="sans-serif">MEMBERS</text><text x="760" y="430" fill="white" font-size="34" font-family="sans-serif" font-weight="700">${esc(members)}</text>
      <text x="520" y="490" fill="#cbd5e1" font-size="28" font-family="sans-serif">TAG</text><text x="690" y="490" fill="white" font-size="34" font-family="sans-serif" font-weight="700">RAD SKY</text>
      <text x="520" y="590" fill="${accent}" font-size="26" font-family="sans-serif">${esc(custom.botName(ctx.sessionId)).slice(0, 30)}</text>
    </svg>`);
    const base = sharp(svg);
    if (avatar) layers.push({ input: await circle(avatar, 360), left: 80, top: 100 });
    const out = await base.composite(layers).jpeg({ quality: 90 }).toBuffer();
    return ctx.send({ image: out, caption: `🪪 ${name}\n${isPremium ? '💎 Premium golden card' : '🔵 Kakashi X member card'}\nAge: ${age} • Members: ${members}\nTag: RAD SKY` });
  }
};
