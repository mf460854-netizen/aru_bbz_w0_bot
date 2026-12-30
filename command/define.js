// auto-added: .define — dictionary meaning of an english word
const axios = require('axios');
const theme = require('../lib/theme');
const { sc } = require('../lib/util');
const get = async (url, o = {}) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0' }, ...o })).data;
const need = (ctx, hint) => ctx.reply(theme.usageCard(`${ctx.prefix}${ctx.matched} ${hint}`));

module.exports = {
  name: 'define',
  alias: ['dictionary','meaning'],
  category: 'tools',
  description: 'dictionary meaning of an english word',
  run: async (ctx) => {
    try {
  const w = ctx.raw.trim().split(/\s+/)[0]; if (!w) return need(ctx, '<word>');
  const d = (await get('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w)))[0];
  const lines = d.meanings.slice(0, 3).flatMap((m) => [`📘 ${m.partOfSpeech}`, '❝ ' + (m.definitions[0] && m.definitions[0].definition) + ' ❞', '']);
  return ctx.reply(theme.box('📖 ' + sc(d.word), lines));
    } catch (e) {
      console.error('[define]', e.message);
      return ctx.reply('❌ ' + sc('failed, try again later'));
    }
  }
};
