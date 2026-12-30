// the written version of the intro video (feature list), used as the caption of .cv / .botinfo / .botinfo2
const config = require('../config');
const theme = require('./theme');
const loader = require('./loader');
const { sc } = require('./util');
const up = (s) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m` : `${m}m`; };
const make = (name) => {
  const p = config.prefix;
  return theme.box('🦊 ' + name, [
    `👑 ${sc('creator')} : ARIYAN`, `📦 ${sc('commands')} : ${loader.all().length}`, `⏱ ${sc('uptime')} : ${up(process.uptime())}`, '',
    `⚡ ${sc('super fast, ban-safe (rate limiter + health)')}`,
    `🎀 ${sc('menu')} ${p}menu • ${p}menu2 (${sc('liquid glass web')}) • ${p}menu3`,
    `🔗 ${sc('pair from whatsapp / group / portal')} ${p}pair • ${p}pair2 • ${p}pairc`,
    `🛡 ${sc('group shield')}: ${p}anti all • ${p}antimedia • ${p}protect • ${p}panic`,
    `💎 ${sc('premium shop')} (bKash / Nagad / Rocket) ${p}buy2`,
    `🤖 ${sc('ai that remembers, sees and speaks')} ${p}chat • ${p}see • ${p}aivoice`,
    `🎶 ${sc('songs as forwarded voice')} • ${sc('smart download queue')}`,
    `🪙 ${sc('economy, games, weekly quiz')} ${p}wallet2 • ${p}quiz`,
    `🧰 ${sc('view-once')} ${p}vv • ${sc('group status')} ${p}gstatus • ${p}hack2 • ${p}health2`,
    '', `🎬 ${p}cv  ➜  ${sc('watch this video again')}`
  ]);
};
module.exports = { make };
