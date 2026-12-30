// Same look as the WhatsApp cards, adapted for Telegram HTML (parse_mode: 'HTML').
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const POWERED = () => { try { return require('./theme').POWERED; } catch (_) { return 'ʀᴀᴅ sᴋʏ'; } };

// box('⚡ Ping Pong', ['Speed: <b>12ms</b>', '', 'line two'])  — lines are NOT escaped (pass already-safe HTML)
const box = (title, lines = []) => [
  `╭─❀ <b>${esc(title)}</b> ❒`,
  ...lines.map((l) => (l === '' ? '❏' : `❏ ➫ ${l}`)),
  `╰─✆ <i>Powered by: ${esc(POWERED())}</i> ❒`
].join('\n');

module.exports = { box, esc };
