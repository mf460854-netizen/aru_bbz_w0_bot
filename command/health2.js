const webcmd = require('../lib/webcmd');
const pages = require('../lib/webpages');
const sessions = require('../lib/sessions');
const stats = require('../lib/sessionstats');
const rl = require('../lib/ratelimit');
const config = require('../config');
const dur = (ms) => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };
module.exports = {
  name: 'health2',
  alias: ['healthweb', 'sessions2'],
  category: 'owner',
  description: 'session health dashboard (web view, owner)',
  run: async (ctx) => {
    if (!ctx.isOwner) return;
    const l = sessions.list().map((id) => stats.summary(id));
    const name = webcmd.botName(ctx);
    const good = l.filter((s) => s.flag === 'good' && s.online).length;
    const page = () => pages.infoPage({ botName: name, icon: '🩺', title: 'Session Health', sub: 'every connected number', pills: [l.length + ' numbers', good + ' healthy', 'limit ' + rl.RATE + '/s'],
      sections: [
        { title: 'Overview', tiles: [{ i: '🟢', v: String(l.filter((s) => s.online).length), l: 'ONLINE' }, { i: '🔴', v: String(l.filter((s) => !s.online).length), l: 'OFFLINE' }, { i: '🔁', v: String(l.reduce((a, s) => a + s.closes1h, 0)), l: 'RECONNECTS / H' }, { i: '📤', v: String(l.reduce((a, s) => a + s.sent1m, 0)), l: 'SENT / MIN' }] },
        ...l.slice(0, 25).map((s) => ({ title: (s.flag === 'good' ? '🟢 ' : s.flag === 'warn' ? '🟡 ' : '🔴 ') + '+' + s.id, rows: [['State', s.online ? 'online ' + dur(s.upMs) : 'offline'], ['Identity', s.identity], ['Reconnects (1h)', String(s.closes1h)], ['Last close code', s.lastClose ? String(s.lastClose.code) : '—'], ['Messages', s.sent1m + ' out / ' + s.recv1m + ' in per min']] }))
      ], buttons: [{ label: '🔧 ' + config.prefix + 'vvfix', copy: config.prefix + 'vvfix' }, { label: '🩺 ' + config.prefix + 'health', copy: config.prefix + 'health' }, { label: '📜 ' + config.prefix + 'menu2', copy: config.prefix + 'menu2' }] });
    return webcmd.reply(ctx, page, '🩺 ʜᴇᴀʟᴛʜ', l.map((s) => '+' + s.id + (s.online ? ' 🟢' : ' 🔴')));
  }
};
