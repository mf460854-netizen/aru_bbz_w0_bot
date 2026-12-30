// Info/search/utility engine — one module, many aliases (keyless public APIs).
// .lyrics <artist - title> / .imdb <movie> / .wiki <query> / .recipe <dish> / .define <word>
// .weather <city> / .translate [lang] <text> / .currency <amt> <from> <to> / .news / .ytsearch <q>
// .myip / .tinyurl <url> / .bitly <url> / .ssweb <url> / .qr <text>
const axios = require('axios');
const yts = require('yt-search');
const { tr, react, sendImage } = require('../lib/shadow-util');
const enc = encodeURIComponent;
const J = async (u, opts) => { const { data } = await axios.get(u, { timeout: 30000, ...opts }); return data; };

const handlers = {
  lyrics: async (ctx, a) => {
    const parts = a.split(/\s*-\s*|\s+by\s+/i); if (parts.length < 2) return ctx.reply('🎵 ' + tr(ctx, 'usage') + ': .lyrics ' + tr(ctx, 'artist') + ' - ' + tr(ctx, 'title'));
    const d = await J('https://api.lyrics.ovh/v1/' + enc(parts[0].trim()) + '/' + enc(parts.slice(1).join(' ').trim()));
    if (!d || !d.lyrics) throw new Error('not found');
    return ctx.reply('🎵 *' + parts.join(' - ') + '*\n\n' + String(d.lyrics).slice(0, 1500));
  },
  imdb: async (ctx, a) => {
    const d = await J('https://www.omdbapi.com/?apikey=c7d9eed3&t=' + enc(a));
    if (!d || d.Response === 'False') throw new Error('not found');
    const t = `🎬 *${d.Title}* (${d.Year})\n🎭 ${d.Genre}\n⭐ ${d.imdbRating}\n📜 ${String(d.Plot || '').slice(0, 400)}`;
    if (d.Poster && d.Poster !== 'N/A') { try { await sendImage(ctx, d.Poster, t); return; } catch (_) {} }
    return ctx.reply(t);
  },
  wiki: async (ctx, a) => {
    const d = await J('https://en.wikipedia.org/api/rest_v1/page/summary/' + enc(a));
    if (!d || d.type === 'disambiguation' || !d.extract) throw new Error('not found');
    const t = `📚 *${d.title}*\n\n${String(d.extract).slice(0, 800)}`;
    if (d.thumbnail && d.thumbnail.source) { try { await sendImage(ctx, d.thumbnail.source, t); return; } catch (_) {} }
    return ctx.reply(t);
  },
  recipe: async (ctx, a) => {
    const d = await J('https://www.themealdb.com/api/json/v1/1/search.php?s=' + enc(a));
    if (!d || !d.meals) throw new Error('not found');
    const m = d.meals[0];
    return ctx.reply(`🍳 *${m.strMeal}*\n🌐 ${m.strArea || ''} / ${m.strCategory || ''}\n\n${String(m.strInstructions || '').slice(0, 800)}\n▶️ ${m.strYoutube || ''}`);
  },
  define: async (ctx, a) => {
    const d = await J('https://api.dictionaryapi.dev/api/v2/entries/en/' + enc(a));
    if (!Array.isArray(d) || !d[0]) throw new Error('not found');
    const w = d[0]; const def = w.meanings && w.meanings[0] && w.meanings[0].definitions && w.meanings[0].definitions[0];
    return ctx.reply(`📖 *${w.word}* ${w.phonetic || ''}\n(${(w.meanings && w.meanings[0] && w.meanings[0].partOfSpeech) || ''})\n\n${def ? def.definition : ''}`);
  },
  weather: async (ctx, a) => {
    const d = await J('https://api.openweathermap.org/data/2.5/weather?q=' + enc(a) + '&appid=d97e458517de3eac6d3c50abcdcbe0e7&units=metric');
    if (!d || d.cod !== 200) throw new Error('not found');
    return ctx.reply(`🌤️ *${d.name}, ${d.sys && d.sys.country}*\n🌡️ ${d.main && d.main.temp}°C\n☁️ ${(d.weather && d.weather[0] && d.weather[0].description) || ''}\n💧 ${d.main && d.main.humidity}%`);
  },
  translate: async (ctx, a) => {
    let tl = 'en', text = a;
    const m = a.match(/^([a-z]{2})\s+([\s\S]+)/i);
    if (m) { tl = m[1].toLowerCase(); text = m[2]; }
    if (!text) return ctx.reply('🌐 ' + tr(ctx, 'usage') + ': .translate [lang] <text>');
    const r = await J('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + tl + '&dt=t&q=' + enc(text));
    if (!Array.isArray(r) || !r[0]) throw new Error('failed');
    const out = r[0].map((x) => x[0]).join('');
    return ctx.reply('🌐 → ' + tl + '\n\n' + out);
  },
  currency: async (ctx, a) => {
    const m = a.match(/(\d+(?:\.\d+)?)?\s*([a-z]{3})\s*(?:to)?\s*([a-z]{3})/i);
    if (!m) return ctx.reply('💱 ' + tr(ctx, 'usage') + ': .currency 10 usd bdt');
    const amt = parseFloat(m[1] || '1'), from = m[2].toUpperCase(), to = m[3].toUpperCase();
    const d = await J('https://api.exchangerate-api.com/v4/latest/' + from);
    if (!d || !d.rates || !d.rates[to]) throw new Error('pair not found');
    return ctx.reply('💱 ' + amt + ' ' + from + ' = ' + (amt * d.rates[to]).toFixed(2) + ' ' + to);
  },
  news: async (ctx) => {
    const d = await J('https://newsapi.org/v2/top-headlines?country=us&apiKey=e53dace5235742d6b6889de64cfbf949');
    if (!d || !d.articles || !d.articles.length) throw new Error('no news');
    const top = d.articles.slice(0, 6).map((x, i) => (i + 1) + '. ' + x.title + '\n' + (x.url || '')).join('\n\n');
    return ctx.reply('📰 ' + tr(ctx, 'top news') + '\n\n' + top);
  },
  ytsearch: async (ctx, a) => {
    if (!a) return ctx.reply('🔍 ' + tr(ctx, 'provide a query'));
    const r = await yts(a);
    const v = r && r.videos && r.videos[0];
    if (!v) throw new Error('no results');
    return ctx.reply('🔍 *' + v.title + '*\n⏱️ ' + (v.timestamp || '') + '\n👀 ' + (v.views || '') + ' views\n▶️ ' + v.url);
  },
  myip: async (ctx) => {
    const d = await J('https://api.ipify.org?format=json');
    let geo = ''; try { const g = await J('https://ipapi.co/' + d.ip + '/json/'); geo = '\n📍 ' + (g.city || '') + ', ' + (g.country_name || ''); } catch (_) {}
    return ctx.reply('🌐 ' + tr(ctx, 'your ip') + ': ' + d.ip + geo);
  },
  tinyurl: async (ctx, a) => {
    if (!/^https?:\/\//i.test(a)) return ctx.reply('🔗 ' + tr(ctx, 'provide a url'));
    const r = await axios.get('https://tinyurl.com/api-create.php?url=' + enc(a), { timeout: 15000, responseType: 'text' });
    return ctx.reply('🔗 ' + (typeof r.data === 'string' ? r.data.trim() : 'failed'));
  },
  bitly: async (ctx, a) => {
    if (!/^https?:\/\//i.test(a)) return ctx.reply('🔗 ' + tr(ctx, 'provide a url'));
    const d = await J('https://apis.davidcyriltech.my.id/bitly?link=' + enc(a));
    if (!d || (!d.result && !d.shorturl)) throw new Error('failed');
    return ctx.reply('🔗 ' + (d.result || d.shorturl));
  },
  ssweb: async (ctx, a) => {
    if (!/^https?:\/\//i.test(a)) return ctx.reply('📸 ' + tr(ctx, 'provide a url'));
    await sendImage(ctx, 'https://image.thum.io/get/width/1280/crop/720/fullpage/' + enc(a), '📸 ' + a);
  },
  qr: async (ctx, a) => {
    if (!a) return ctx.reply('🔳 ' + tr(ctx, 'provide text'));
    await sendImage(ctx, 'https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=' + enc(a), '🔳 ' + a);
  }
};

const NAMES = Object.keys(handlers);
module.exports = {
  name: 'lyrics',
  alias: NAMES.filter((n) => n !== 'lyrics'),
  category: 'tools',
  description: 'info/search/utility (lyrics/imdb/wiki/recipe/define/weather/translate/currency/news/ytsearch/myip/tinyurl/bitly/ssweb/qr)',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    const fn = handlers[key];
    if (!fn) return ctx.reply('⚠️ ' + tr(ctx, 'unknown tool'));
    await react(ctx, '⏳');
    try { await fn(ctx, (ctx.raw || '').trim()); await react(ctx, '✅'); }
    catch (e) { console.error('[' + key + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'failed') + ': ' + e.message); }
  }
};
