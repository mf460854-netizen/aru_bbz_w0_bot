require('dotenv').config();
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '16'; // more parallel file / dns / crypto work
require('./lib/perf'); // keep-alive connections + ipv4-first dns

const { loadCommands, loadAll } = require('./lib/loader');
const { startTelegram, announceRestart } = require('./lib/telegram');
const { startCustomizeBot } = require('./lib/customize-bot');
const { restoreAll, startWatchdog } = require('./lib/whatsapp');

process.on('unhandledRejection', (error) => { console.error('[unhandledRejection]', error?.message || error); require('./lib/monitor').error('unhandledRejection', error); });
process.on('uncaughtException', (error) => { console.error('[uncaughtException]', error?.message || error); require('./lib/monitor').error('uncaughtException', error); });

(async () => {
  loadAll();
  try { require('./lib/webpanel').start(); } catch (e) { console.error('[webpanel]', e.message); }
  try { require('./lib/contest').start((sid) => { const v = require('./lib/sessions').active.get(String(sid)); return v && (typeof v.sendMessage === 'function' ? v : v.sock); }); } catch (e) { console.error('[contest]', e.message); }
  try { require('./lib/timecapsule').start((sid) => { const v = require('./lib/sessions').active.get(String(sid)); return v && (typeof v.sendMessage === 'function' ? v : v.sock); }); } catch (e) { console.error('[timecapsule]', e.message); }
  setTimeout(() => { require('./lib/startupnotice').run().catch((e) => console.error('[startupnotice]', e.message)); }, 20000);
  require('./lib/monitor').start();
  const bot = startTelegram();        // pair bot (BOT_TOKEN)
  startCustomizeBot();                 // separate customize-panel bot (CUSTOMIZE_BOT_TOKEN)
  await restoreAll();
  startWatchdog();
  if (bot) await announceRestart(bot);
})();
