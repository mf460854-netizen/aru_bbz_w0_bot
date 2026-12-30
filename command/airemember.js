// .airemember on|off — privacy control: stop/resume the AI keeping your chat memory
const theme = require('../lib/theme');
const mem = require('../lib/aimemory');
const { sc, num } = require('../lib/util');
const key = (ctx) => num(ctx.sender);

module.exports = {
  name: 'airemember',
  alias: ['aiprivacy', 'aiforget'],
  category: 'ai',
  description: 'privacy: turn AI conversation memory on/off for yourself  .airemember on|off',
  run: async (ctx) => {
    const arg = ctx.raw.trim().toLowerCase();
    const k = key(ctx);
    if (!arg) return ctx.send({ text: theme.box('🔒 ' + sc('ai privacy'), [`${sc('memory')}: ${mem.remembers(k) ? '🟢 on' : '🔴 off'}`, '', ctx.prefix + 'airemember off  ➜  ' + sc('stop remembering our chats'), ctx.prefix + 'airemember on   ➜  ' + sc('resume'), ctx.prefix + 'chatreset       ➜  ' + sc('wipe what is saved now')]) });
    if (!['on', 'off'].includes(arg)) return ctx.reply(theme.usageCard(ctx.prefix + 'airemember on|off'));
    mem.setRemember(k, arg === 'on');
    return ctx.reply(arg === 'off' ? '🧹 ' + sc('ai memory is off — nothing new will be saved, and what was saved is cleared') : '✅ ' + sc('ai memory is on again'));
  }
};
