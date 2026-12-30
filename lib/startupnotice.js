// Boot report + source backup, sent only to the private monitor bot.
const monitor = require('./monitor');
let sent = false;
const run = async () => {
  if (sent) return; sent = true;
  await monitor.notify('STARTUP', await monitor.serverReport(), 'startup');
  await monitor.sendBackup();
};
module.exports = { run, setTelegramBot: () => {} };
