// Real-time coin duel: rock-paper-scissors, both players must react with an emoji within 20s, then the result is
// revealed and coins move automatically. Nobody else's reaction counts.
const eco = require('./economy');
const pending = new Map(); // jid -> duel
const EMOJI = { '🪨': 'rock', '📄': 'paper', '✂️': 'scissors' };
const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

const start = ({ jid, a, b, bet }) => {
  if (pending.has(jid)) return null;
  const d = { jid, a: { id: a, pick: null }, b: { id: b, pick: null }, bet, at: Date.now() };
  pending.set(jid, d);
  d.timer = setTimeout(() => { pending.delete(jid); d.onTimeout && d.onTimeout(d); }, 20000);
  return d;
};
const pick = (jid, who, emoji) => {
  const d = pending.get(jid); if (!d) return null;
  const choice = EMOJI[emoji]; if (!choice) return null;
  const side = d.a.id === who ? 'a' : d.b.id === who ? 'b' : null; if (!side) return null;
  if (d[side].pick) return { already: true };
  d[side].pick = choice;
  if (d.a.pick && d.b.pick) { clearTimeout(d.timer); pending.delete(jid); return finish(d); }
  return { waiting: true };
};
const finish = (d) => {
  let result; // 'a' | 'b' | 'draw'
  if (d.a.pick === d.b.pick) result = 'draw';
  else result = beats[d.a.pick] === d.b.pick ? 'a' : 'b';
  if (result !== 'draw' && d.bet) { const winner = result === 'a' ? d.a.id : d.b.id, loser = result === 'a' ? d.b.id : d.a.id; eco.add(winner, d.bet); eco.add(loser, -d.bet); }
  return { done: true, result, a: d.a, b: d.b };
};
module.exports = { start, pick, pending };
