// .health (owner) — every connected number: online, reconnects, messages per minute, identity.  .health2 = web view.
const theme = require('../lib/theme');
const sessions = require('../lib/sessions');
const stats = require('../lib/sessionstats');
const rl = require('../lib/ratelimit');
const { sc } = require('../lib/util');
const dur = (ms) => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };
const rows = () => sessions.list().map((id) => stats.summary(id));
module.exports = {
  name: 'health',
  alias: ['sessionhealth', 'botshealth'],
  category: 'owner',
  description: 'health of every connected number (owner)',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const l = rows(); if (!l.length) return ctx.reply('ℹ️ ' + sc('no sessions'));
    const ico = { good: '🟢', warn: '🟡', bad: '🔴' };
    return ctx.send({ text: theme.box('🩺 ' + sc('session health') + ` (${l.length})`, [...l.flatMap((s) => [`${ico[s.flag]} +${s.id} ${s.online ? '' : '(offline)'}`, `   ⏱ ${s.online ? dur(s.upMs) : '—'} • 🆔 ${s.identity} • 🔁 ${s.closes1h}/h`, `   📤 ${s.sent1m}/min • 📥 ${s.recv1m}/min`]), '', `🛡 ${sc('send limit')}: ${rl.RATE}/s (burst ${rl.BURST})`, ctx.prefix + 'health2  ➜  ' + sc('web view')]) });
  }
};
