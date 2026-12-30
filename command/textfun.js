// Text-fun engine — one module, many aliases (pure-local arrays + random %).
// .truth / .dare / .roast (reply) / .ship / .flirt / .compliment / .tareef / .insult
// .rps / .slot / .stupidcheck / .hotcheck / .smartcheck / .gaycheck / .coolcheck ...
const { tr } = require('../lib/shadow-util');
const R = (a) => a[Math.floor(Math.random() * a.length)];
const repliedNum = (ctx) => { const q = ctx.msg && ctx.msg.message && ctx.msg.message.extendedTextMessage && ctx.msg.message.extendedTextMessage.contextInfo; return q && q.participant ? String(q.participant).split('@')[0] : null; };

const TRUTH = ['What is your biggest fear?', 'Have you ever lied to a friend?', 'What is your most embarrassing moment?', 'Who is your secret crush?', 'What is the naughtiest thing you have done?', 'Have you ever cheated in a game?', 'What is a weird habit you have?', 'What is the biggest mistake of your life?'];
const DARE = ['Sing a song for 30 seconds', 'Send your last selfie', 'Do 10 push-ups', 'Speak in a funny voice for 2 minutes', 'Tell a joke right now', 'Send a voice note saying "I love you"', 'Change your name to "Potato" for 1 hour', 'Compliment the person above you'];
const ROAST = ['You have a face for radio', 'Your brain is like a 2GB pendrive', 'You are the reason they put instructions on shampoo', 'Even autocorrect gives up on you', 'You are proof that evolution can go backwards', 'Mirror breaks before you do'];
const FLIRT = ['Are you wifi? Because I feel a connection', 'Do you have a map? I got lost in your eyes', 'Are you a magician? Because whenever I look at you everyone else disappears', 'You must be tired from running in my mind all day', 'Is your name Google? Because you have everything I search for'];
const COMP = ['You light up every room you enter', 'Your smile is contagious', 'You are stronger than you think', 'You bring out the best in others', 'You are a gift to the people around you'];
const INSULT = ['You are as useless as the "ueue" in "queue"', 'I would agree with you but then we would both be wrong', 'You have your whole life to be an idiot, why not take a break today?', 'I am not insulting you, I am describing you'];

const CHECK = { stupidcheck: 'stupid', hotcheck: 'hot', smartcheck: 'smart', gaycheck: 'gay', coolcheck: 'cool', waifucheck: 'waifu material', evilcheck: 'evil', dogcheck: 'a dog', uncleancheck: 'unclean', greatcheck: 'great' };

const HAND = {
  truth: (ctx) => R(TRUTH),
  dare: (ctx) => R(DARE),
  roast: (ctx) => { const n = repliedNum(ctx); return (n ? '@' + n + ' ' : '') + R(ROAST); },
  insult: (ctx) => { const n = repliedNum(ctx); return (n ? '@' + n + ' ' : '') + R(INSULT); },
  flirt: (ctx) => R(FLIRT), pickup: (ctx) => R(FLIRT),
  compliment: (ctx) => R(COMP), tareef: (ctx) => R(COMP), respect: (ctx) => '🫡 ' + R(COMP),
  goodword: (ctx) => R(COMP),
  ship: (ctx) => { const n = repliedNum(ctx) || (ctx.raw || '').replace(/\D/g, ''); const pct = Math.floor(Math.random() * 101); return '💕 ' + tr(ctx, 'compatibility') + ': ' + pct + '% ' + (pct > 70 ? '💖' : pct > 40 ? '💛' : '💔'); },
  couple: (ctx) => '💑 ' + tr(ctx, 'match') + ': ' + Math.floor(Math.random() * 101) + '%',
  hack: (ctx) => '```\n' + ['initiating hack...', 'bypassing firewall...', 'decrypting packets...', 'access granted ✅'].join('\n') + '\n```',
  rps: (ctx) => { const a = (ctx.raw || '').toLowerCase(); const c = R(['rock', 'paper', 'scissors']); const win = { rock: 'scissors', paper: 'rock', scissors: 'paper' }; if (a === c) return '🤝 ' + tr(ctx, 'draw') + ': ' + c; return (win[a] === c ? '🎉 ' + tr(ctx, 'you win') : '💀 ' + tr(ctx, 'bot wins')) + ' (' + tr(ctx, 'bot') + ': ' + c + ')'; },
  slot: (ctx) => { const s = [R(['🍎', '🍊', '🍇', '🍒', '7️⃣', '💰']), R(['🍎', '🍊', '🍇', '🍒', '7️⃣', '💰']), R(['🍎', '🍊', '🍇', '🍒', '7️⃣', '💰'])]; return '🎰 ' + s.join(' | ') + (s[0] === s[1] && s[1] === s[2] ? '\n🎉 ' + tr(ctx, 'jackpot') : ''); }
};

const NAMES = [...Object.keys(HAND), ...Object.keys(CHECK)];
module.exports = {
  name: 'truth',
  alias: NAMES.filter((n) => n !== 'truth'),
  category: 'fun',
  description: 'truth/dare/roast/ship/flirt/check/rps/slot',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    if (CHECK[key]) {
      const n = repliedNum(ctx); const pct = Math.floor(Math.random() * 101);
      return ctx.reply((n ? '@' + n + ' is ' : '') + pct + '% ' + CHECK[key] + ' ' + (pct > 80 ? '🔥' : pct > 50 ? '✨' : '😅'));
    }
    const fn = HAND[key];
    if (!fn) return ctx.reply('⚠️ ' + tr(ctx, 'unknown fun'));
    return ctx.reply(fn(ctx));
  }
};
