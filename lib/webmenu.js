// Builds + sends the in-chat web menu (.menu2). trySend returns true when the web view was sent.
const loader = require('./loader');
const config = require('../config');
const richhtml = require('./richhtml');
const pages = require('./webpages');
const { botName } = require('./webcmd');

const PAGE = 150;
const trim = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const groupBy = () => { const by = {}; for (const c of loader.all()) { const k = (c.category || 'other').toLowerCase(); (by[k] = by[k] || []).push(c); } return by; };
const FEATURED = ['menu', 'menu2', 'ping', 'p', 'play', 'video', 'ai', 'sticker', 'tiktok', 'instagram', 'owner', 'pr', 'wallet', 'premium', 'report'];

const build = (ctx) => {
  const name = botName(ctx);
  const by = groupBy(); const all = loader.all(); const total = all.length;
  const groups = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ n: c.name, d: trim(c.description, 70) }))]));
  const catList = Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => ({ k, n: v.length, i: pages.iconName(k) }));
  const arg = (ctx.args[0] || '').toLowerCase();
  if (!arg || !by[arg]) {
    const have = new Set(all.map((c) => c.name));
    return pages.overviewPage({ botName: name, prefix: config.prefix, total, cats: catList, groups, featured: FEATURED.filter((n) => have.has(n)) });
  }
  const list = by[arg].slice().sort((a, b) => a.name.localeCompare(b.name));
  const nPages = Math.max(1, Math.ceil(list.length / PAGE));
  const page = Math.min(nPages, Math.max(1, parseInt(ctx.args[1], 10) || 1));
  const cmds = list.slice((page - 1) * PAGE, page * PAGE).map((c) => ({ n: c.name, d: trim(c.description, 70) }));
  return pages.menuPage({ botName: name, category: arg, cmds, prefix: config.prefix, total: list.length, cats: catList, page, pages: nPages });
};

const trySend = async (ctx) => {
  if (String(process.env.WEB_MENU || 'on').toLowerCase() === 'off') return false;
  if (!(await richhtml.supported(ctx.sock))) return false;
  await richhtml.send(ctx.sock, ctx.jid, build(ctx), ctx.msg);
  return true;
};
module.exports = { trySend, build };
