// Ban protection: every connected number gets its own send "token bucket" (default 4 messages / second, burst 12).
// A command that sends many messages (broadcast, tagall, big menus ...) is slowed down to a human-safe speed instead of
// firing everything at WhatsApp at once — that burst pattern is what gets numbers flagged.
//   .env  RL_RATE=4  RL_BURST=12  RL_OFF=1 (disable)
const RATE = Math.max(0.5, Number(process.env.RL_RATE || 4));
const BURST = Math.max(2, Number(process.env.RL_BURST || 12));
const OFF = ['1', 'true', 'yes'].includes(String(process.env.RL_OFF || '').toLowerCase());
const MAX_WAIT = 20000;
const buckets = new Map();

const take = async (id) => {
  if (OFF) return 0;
  const key = String(id);
  const b = buckets.get(key) || { tokens: BURST, last: Date.now(), waiting: 0 };
  buckets.set(key, b);
  let waited = 0;
  for (;;) {
    const now = Date.now();
    b.tokens = Math.min(BURST, b.tokens + ((now - b.last) / 1000) * RATE);
    b.last = now;
    if (b.tokens >= 1) { b.tokens -= 1; return waited; }
    if (waited >= MAX_WAIT) return waited; // never block a reply forever
    const need = Math.ceil(((1 - b.tokens) / RATE) * 1000) + Math.floor(Math.random() * 40);
    b.waiting++;
    await new Promise((r) => setTimeout(r, need));
    b.waiting--;
    waited += need;
  }
};
const pending = (id) => (buckets.get(String(id)) || {}).waiting || 0;
module.exports = { take, pending, RATE, BURST };
