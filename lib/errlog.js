// Command crashes go to the private monitor bot, never to WhatsApp.
const report = async (sock, commandName, err) => { try { await require('./monitor').error(`command .${commandName}`, err); } catch (_) {} };
module.exports = { report };
