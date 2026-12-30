// Telegram alerts to the owner: a number connected / got logged out / banned / replaced by another login / flapping.
const monitor = require('./monitor');
const setBot = () => {};
const notify = (html, key, windowMs = 60000) => monitor.notify('SESSION', html, key, windowMs).catch(() => {});

const REASON = { 401: '🚪 logged out / unlinked from the phone', 440: '🔁 another login replaced this one', 411: '⚠️ multi-device mismatch' };
// 403 (banned) is handled by onBanned below instead — it is a final event, not a retryable one, so it gets its own one-time message
const onClose = (number, status) => (REASON[status] ? notify(`🔴 <b>+${number}</b> disconnected\n${REASON[status]} (code ${status})`, `c${number}`) : null);
const onOpen = (number) => monitor.onConnect(number).catch(() => {});
// sent exactly once per ban (6h window as a safety net against a weird double-fire), not repeated on every retry
const onBanned = (number) => notify(`🚫 <b>+${number}</b> appears to be BANNED by WhatsApp (code 403).\nThe bot has stopped retrying this number — pair a different number to keep going.`, `ban${number}`, 6 * 3600000);
const onFlapping = (number) => notify(`⚠️ <b>+${number}</b> keeps disconnecting and reconnecting. Pausing it for 2 minutes instead of retrying nonstop — this can also mean WhatsApp is rate-limiting this server right now.`, `flap${number}`, 15 * 60000);

module.exports = { setBot, notify, onClose, onOpen, onBanned, onFlapping };
