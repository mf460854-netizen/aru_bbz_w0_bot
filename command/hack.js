// .hack [@user | name] — a prank "hacking" sequence (edits one message step by step). Nothing is hacked, it is only text.
// .hack2 — the same prank as an animated terminal web view.
const theme = require('../lib/theme');
const { sc, num } = require('../lib/util');

const bar = (p) => '█'.repeat(Math.round(p / 10)) + '░'.repeat(10 - Math.round(p / 10)) + ' ' + p + '%';
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const fakeIp = () => `${rnd(11, 223)}.${rnd(0, 255)}.${rnd(0, 255)}.${rnd(1, 254)}`;
const DEVICES = ['Redmi Note 12', 'Samsung A54', 'iPhone 13', 'Realme C55', 'Infinix Hot 30', 'Oppo A78', 'Vivo Y27'];
const nameOf = (ctx) => {
  try {
    const { unwrap, contextInfo } = require('../lib/message');
    const c = contextInfo(unwrap(ctx.msg.message)) || {};
    const j = (c.mentionedJid && c.mentionedJid[0]) || c.participant;
    if (j) return '@' + num(j);
  } catch (_) {}
  return ctx.raw.trim().slice(0, 30) || 'target';
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  name: 'hack',
  alias: ['hacker', 'hackprank'],
  category: 'fun',
  description: 'prank hacking sequence (just for fun)',
  run: async (ctx) => {
    const t = nameOf(ctx);
    const mentions = t.startsWith('@') ? [t.slice(1) + '@s.whatsapp.net'] : [];
    const ip = fakeIp(), dev = DEVICES[rnd(0, DEVICES.length - 1)];
    const steps = [
      [8, '🔌 connecting to target...'], [19, '🛰 locating device  •  ' + dev], [31, '🌐 tracing ip  •  ' + ip], [44, '🔓 bypassing firewall'],
      [58, '🧬 injecting payload'], [71, '📂 reading chats  •  ' + rnd(120, 980) + ' files'], [84, '🔑 cracking password  •  ' + Math.random().toString(36).slice(2, 10)], [96, '📤 uploading data...']
    ];
    const frame = (p, line, done) => theme.box('💀 ' + sc('hack'), [`🎯 ${sc('target')} : ${t}`, `📶 ${bar(p)}`, '', line, '', done ? `✅ ${sc('access granted')}\n🔐 ${sc('password')} : ${'*'.repeat(rnd(7, 10))}\n⚠️ ${sc('just a prank — nothing was hacked')} 😆` : `⏳ ${sc('please wait')}...`]);
    let first = null;
    try { first = await ctx.sock.sendMessage(ctx.jid, { text: frame(0, '🚀 starting...', false), mentions }, { quoted: ctx.msg }); } catch (_) { return; }
    for (const [p, line] of steps) {
      await sleep(900);
      try { await ctx.sock.sendMessage(ctx.jid, { text: frame(p, line, false), edit: first.key, mentions }); } catch (_) { break; }
    }
    await sleep(1000);
    try { await ctx.sock.sendMessage(ctx.jid, { text: frame(100, '✔ finished', true), edit: first.key, mentions }); } catch (_) { await ctx.send({ text: frame(100, '✔ finished', true), mentions }); }
  }
};
