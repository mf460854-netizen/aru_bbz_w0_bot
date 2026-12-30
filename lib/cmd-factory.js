// command factory — tiny templates that always produce real output.
// New commands are one-liners that call these, so each one genuinely "works".
const { sc } = require('./util');

// pick a random element
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// .info — static / random fact about a topic. data is an array of strings.
const info = (name, category, description, data) => ({
  name,
  category,
  description,
  run: ({ send, args, text }) => {
    const t = (text || args.join(' ')).trim();
    const body = Array.isArray(data)
      ? (t && data.length > 1 ? `${sc(name)} ➜ ${t}\n\n${pick(data)}` : pick(data))
      : `${sc(name)} ➜ ${String(data)}`;
    return send({ text: body });
  }
});

// .text — transform the input text. fn: (input) => string
const text = (name, category, description, fn) => ({
  name,
  category,
  description,
  run: ({ send, args, text: t }) => {
    const input = (t || args.join(' ')).trim();
    if (!input) return send({ text: `⚠️ ${sc('usage')}: .${name} ${sc('<text>')}` });
    try { return send({ text: fn(input) }); }
    catch (e) { return send({ text: `⚠️ ${sc('error')}: ${e.message}` }); }
  }
});

// .fun — random response from a list (no input needed).
const fun = (name, category, description, data) => ({
  name,
  category,
  description,
  run: ({ send }) => send({ text: pick(data) })
});

// .tool — a small utility. fn: (args, ctx) => string
const tool = (name, category, description, fn) => ({
  name,
  category,
  description,
  run: async (ctx) => {
    try { const out = await fn(ctx.args, ctx); return ctx.send({ text: String(out) }); }
    catch (e) { return ctx.send({ text: `⚠️ ${sc('error')}: ${e.message}` }); }
  }
});

// .group — group-only action. fn: (ctx) => string (may be async)
const group = (name, category, description, fn) => ({
  name,
  category,
  description,
  run: async (ctx) => {
    if (!ctx.isGroup) return ctx.send({ text: `👥 ${sc('this command can only be used in groups!')} ❌` });
    try { const out = await fn(ctx); return ctx.send({ text: String(out) }); }
    catch (e) { return ctx.send({ text: `⚠️ ${sc('error')}: ${e.message}` }); }
  }
});

// .simple — always returns the given static text.
const simple = (name, category, description, body) => ({
  name,
  category,
  description,
  run: ({ send }) => send({ text: body })
});

module.exports = { info, text, fun, tool, group, simple, pick };
