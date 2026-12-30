// Fun + facts + react-emoji engine — one module, many aliases (keyless public APIs).
// .joke / .quote / .fact / .trivia / .riddle / .advice / .catfact / .dogfact / .pickupline
// .laugh / .shy / .sad / .anger / .happy / .cool / .fire ... (react emoji to replied msg)
const axios = require('axios');
const { tr, react } = require('../lib/shadow-util');
const J = async (u) => { const { data } = await axios.get(u, { timeout: 15000 }); return data; };

const API = {
  joke: async (ctx) => { const d = await J('https://official-joke-api.appspot.com/random_joke'); return '😄 *' + d.setup + '*\n\n' + d.punchline; },
  quote: async (ctx) => { const d = await J('https://api.quotable.io/random'); return '💬 *"' + d.content + '"*\n— ' + d.author; },
  dadjoke: async (ctx) => { const d = await J('https://official-joke-api.appspot.com/random_joke'); return '😄 *' + d.setup + '*\n\n' + d.punchline; },
  fact: async (ctx) => { const d = await J('https://uselessfacts.jsph.pl/random.json?language=en'); return '🧠 ' + d.text; },
  randomfact: async (ctx) => { const d = await J('https://uselessfacts.jsph.pl/random.json?language=en'); return '🧠 ' + d.text; },
  trivia: async (ctx) => { const d = await J('https://opentdb.com/api.php?amount=1&type=multiple'); const q = d.results[0]; return '❓ ' + q.question + '\n\n✅ ' + q.correct_answer; },
  riddle: async (ctx) => { const d = await J('https://riddles-api.vercel.app/random'); return '🧩 ' + d.riddle + '\n\n||' + d.answer + '||'; },
  advice: async (ctx) => { const d = await J('https://api.adviceslip.com/advice'); return '💡 ' + d.slip.advice; },
  catfact: async (ctx) => { const d = await J('https://catfact.ninja/fact'); return '🐱 ' + d.fact; },
  dogfact: async (ctx) => { const d = await J('https://dogapi.dog/api/v2/facts'); return '🐶 ' + (d.data && d.data[0] && d.data[0].attributes && d.data[0].attributes.body); },
  pickupline: async (ctx) => { try { const d = await J('https://vinuxd.vercel.app/api/pickup'); return '😘 ' + (d.pickup || d.line || d); } catch (_) { const r = await J('https://rizzapi.vercel.app/random'); return '😘 ' + r.line; } }
};

const EMO = { laugh: '😂', shy: '🙈', sad: '😢', moon: '🌙', anger: '😡', confused: '🤔', heart: '❤️', cool: '😎', star: '⭐', thumbsup: '👍', thumbsdown: '👎', love: '💖', clap: '👏', poop: '💩', skull: '💀' };

module.exports = {
  name: 'joke',
  alias: [...Object.keys(API).filter((k) => k !== 'joke'), ...Object.keys(EMO)],
  category: 'fun',
  description: 'jokes/quotes/facts + react-emoji (laugh/shy/cool/fire...)',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    if (EMO[key]) {
      const q = ctx.msg && ctx.msg.message && ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo;
      const target = (q && q.stanzaId && { remoteJid: ctx.jid, fromMe: false, id: q.stanzaId, participant: q.participant }) || ctx.msg.key;
      try { await ctx.sock.sendMessage(ctx.jid, { react: { text: EMO[key], key: target } }); }
      catch (e) { ctx.reply(EMO[key]); }
      return;
    }
    const fn = API[key];
    if (!fn) return ctx.reply('⚠️ ' + tr(ctx, 'unknown fun'));
    await react(ctx, '⏳');
    try { const out = await fn(ctx); ctx.reply(out); await react(ctx, '✅'); }
    catch (e) { console.error('[' + key + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'failed')); }
  }
};
