// .menu          -> bot info + a LIST button with every category (+ owner / ping buttons)
// .menu <cat>    -> the commands of that category            (the list button sends this for you)
// .menu3         -> the normal (classic) menu                .menu2 -> web view menu
const path = require('path');
const config = require('../config');
const theme = require('../lib/theme');
const loader = require('../lib/loader');
const buttons = require('../lib/buttons');
const custom = require('../lib/custom');
const pages = require('../lib/webpages');
const { sc, num } = require('../lib/util');

const IMAGE = path.join(__dirname, '..', 'assets', 'kakashi-menu.jpg');
const groupBy = () => { const by = {}; for (const c of loader.all()) { const k = (c.category || 'other').toLowerCase(); (by[k] = by[k] || []).push(c); } return by; };
const up = (s) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${m}m ${Math.floor(s % 60)}s`; };
const trim = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

const categoryText = (ctx, cat, list) => {
  const sorted = list.slice().sort((a, b) => a.name.localeCompare(b.name));
  const lines = sorted.map((c) => `• ${ctx.prefix}${sc(c.name)}${c.description ? ' — ' + sc(trim(c.description, 38)) : ''}`);
  const chunks = []; let cur = [];
  for (const l of lines) { if (cur.join('\n').length + l.length > 2800) { chunks.push(cur); cur = []; } cur.push(l); }
  if (cur.length) chunks.push(cur);
  return chunks.map((ch, i) => theme.box(`${pages.icon(cat)} ${sc(cat)} (${sorted.length})${chunks.length > 1 ? ` • ${i + 1}/${chunks.length}` : ''}`, [...ch, '', `⬅️ ${ctx.prefix}${sc('menu')}  •  🎀 ${ctx.prefix}${sc('menu2')}  •  📜 ${ctx.prefix}${sc('menu3')}`]));
};

module.exports = {
  name: 'menu',
  alias: ['help', 'allmenu', 'commands'],
  category: 'system',
  description: 'bot info + category list (tap a category to see its commands)',
  run: async (ctx) => {
    const by = groupBy();
    const arg = (ctx.args[0] || '').toLowerCase();
    if (arg && by[arg]) { for (const text of categoryText(ctx, arg, by[arg])) await ctx.send({ text }); return; }
    if (arg) return ctx.send({ text: theme.box('❌ ' + sc('no such category'), [ctx.prefix + 'menu  ➜  ' + sc('all categories')]) });

    const name = (() => { try { return custom.botName(ctx.sessionId) || config.botName; } catch (_) { return config.botName; } })();
    const cats = Object.entries(by).sort((a, b) => b[1].length - a[1].length);
    const total = loader.all().length;
    const caption = theme.box('🦊 ' + name, [
      `👋 ${sc('hello')} @${num(ctx.sender)}`,
      '',
      `⚡ ${sc('prefix')}   : ${ctx.prefix}`,
      `🛡 ${sc('mode')}     : ${sc(config.mode || 'public')}`,
      `📦 ${sc('commands')} : ${total}`,
      `🗂 ${sc('categories')} : ${cats.length}`,
      `⏱ ${sc('uptime')}   : ${up(process.uptime())}`,
      `👑 ${sc('creator')}  : ARIYAN`,
      '',
      `👇 ${sc('tap')} "${sc('categories')}" ${sc('and choose one')}`,
      `🎀 ${ctx.prefix}menu2 (${sc('web')})  •  📜 ${ctx.prefix}menu3 (${sc('normal')})`
    ]);
    const rows = cats.map(([k, v]) => ({ id: `${ctx.prefix}menu ${k}`, title: `${pages.icon(k)} ${sc(k)}`.slice(0, 24), description: `${v.length} ${sc('commands')}` }));
    const sections = [];
    for (let i = 0; i < rows.length; i += 10) sections.push({ title: `📂 ${i + 1}-${Math.min(i + 10, rows.length)}`, rows: rows.slice(i, i + 10) });
    try {
      await buttons.sendList(ctx.sock, ctx.jid, {
        image: IMAGE, caption, footer: `${sc('created by ariyan')} • ${name}`, listTitle: `🗂 ${sc('categories')}`, sections,
        quick: [{ text: '👑 ᴏᴡɴᴇʀ', id: `${ctx.prefix}owner` }, { text: '🏓 ᴘɪɴɢ', id: `${ctx.prefix}ping` }],
        contextInfo: { mentionedJid: [ctx.sender] }
      }, ctx.msg);
    } catch (e) {
      console.error('[menu list]', e.message);
      // the list layout is not supported here -> the classic menu still works
      return require('./menu3').run(ctx);
    }
  }
};
