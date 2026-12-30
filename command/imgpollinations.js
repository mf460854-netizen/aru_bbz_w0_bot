// Pollinations.ai text-to-image engine — one module, many aliases.
// .flux <text> / .neon <text> / .3dtext / .gaminglogo / .cecan / .cyber / .bts ...
// Keyless: https://image.pollinations.ai/prompt/<enc>?width&height&model&nologo
const { tr, react, sendImage } = require('../lib/shadow-util');
const W = 512, H = 512; // text/logo
const WW = 1280, WH = 720; // wallpaper/theme

// p = prompt template ({text} substituted); text=true needs an argument; w=true → 16:9
const STYLES = {
  flux: { p: '{text}', model: 'flux', text: true }, sdxl: { p: '{text}', model: 'sdxl', text: true },
  pixart: { p: '{text}', model: 'pixart', text: true }, playground: { p: '{text}', model: 'flux', text: true }, pollinations: { p: '{text}', model: 'flux', text: true },
  textimg: { p: '{text}', model: 'flux', text: true }, txt2img: { p: '{text}', model: 'flux', text: true }, text2img: { p: '{text}', model: 'flux', text: true }, aitext: { p: '{text}', model: 'flux', text: true },
  teximg: { p: '{text}', model: 'flux', text: true }, teximage: { p: '{text}', model: 'flux', text: true }, maketext: { p: '{text}', model: 'flux', text: true },
  neon: { p: 'neon glowing text "{text}", dark background', text: true }, neontext: { p: 'neon glowing text "{text}", dark background', text: true },
  glitch: { p: 'glitch effect text "{text}"', text: true }, glitchtext: { p: 'glitch effect text "{text}"', text: true },
  '3dtext': { p: '3d render text "{text}", metallic', text: true }, text3d: { p: '3d render text "{text}", metallic', text: true },
  chrome: { p: 'chrome metallic text "{text}"', text: true }, metal: { p: 'metallic text "{text}"', text: true },
  luxurygold: { p: 'luxury gold text "{text}"', text: true }, goldtext: { p: 'luxury gold text "{text}"', text: true },
  rainbow: { p: 'rainbow colorful text "{text}"', text: true }, rainbowtext: { p: 'rainbow colorful text "{text}"', text: true },
  gradient: { p: 'gradient text "{text}"', text: true }, gradienttext: { p: 'gradient text "{text}"', text: true },
  fire: { p: 'fire burning text "{text}"', text: true }, firetext: { p: 'fire burning text "{text}"', text: true },
  lightning: { p: 'lightning thunder text "{text}"', text: true }, thunder: { p: 'lightning thunder text "{text}"', text: true },
  water: { p: 'water splash text "{text}"', text: true }, watertext: { p: 'water splash text "{text}"', text: true },
  ice: { p: 'ice frozen text "{text}"', text: true }, frozen: { p: 'ice frozen text "{text}"', text: true },
  galaxy: { p: 'galaxy stars text "{text}"', text: true }, space: { p: 'galaxy stars text "{text}"', text: true },
  anime: { p: 'anime style text "{text}"', text: true }, animetext: { p: 'anime style text "{text}"', text: true },
  graffiti: { p: 'graffiti street text "{text}"', text: true }, graffititext: { p: 'graffiti street text "{text}"', text: true },
  floral: { p: 'floral flowers text "{text}"', text: true }, flowers: { p: 'floral flowers text "{text}"', text: true },
  retro: { p: 'retro 80s text "{text}"', text: true }, retrotext: { p: 'retro 80s text "{text}"', text: true },
  horror: { p: 'horror scary text "{text}"', text: true }, scary: { p: 'horror scary text "{text}"', text: true },
  brat: { p: 'brat style text "{text}"', text: true }, furbrat: { p: 'furry brat style text "{text}"', text: true },
  gaming: { p: 'gaming logo "{text}", esports', text: true }, gaminglogo: { p: 'gaming logo "{text}", esports', text: true },
  gfx1: { p: 'gfx esports logo "{text}" style 1', text: true }, gfx2: { p: 'gfx esports logo "{text}" style 2', text: true }, gfx3: { p: 'gfx esports logo "{text}" style 3', text: true },
  gfx4: { p: 'gfx esports logo "{text}" style 4', text: true }, gfx5: { p: 'gfx esports logo "{text}" style 5', text: true }, gfx6: { p: 'gfx esports logo "{text}" style 6', text: true },
  gfx7: { p: 'gfx esports logo "{text}" style 7', text: true }, gfx8: { p: 'gfx esports logo "{text}" style 8', text: true }, gfx9: { p: 'gfx esports logo "{text}" style 9', text: true },
  gfx10: { p: 'gfx esports logo "{text}" style 10', text: true }, gfx11: { p: 'gfx esports logo "{text}" style 11', text: true }, gfx12: { p: 'gfx esports logo "{text}" style 12', text: true },
  blackpink: { p: 'blackpink kpop theme "{text}"', text: true }, randblackpink: { p: 'blackpink kpop theme "{text}"', text: true },
  jennie: { p: 'jennie blackpink theme "{text}"', text: true }, jennie1: { p: 'jennie blackpink theme "{text}"', text: true },
  jisoo: { p: 'jisoo blackpink theme "{text}"', text: true }, rosee: { p: 'rose blackpink theme "{text}"', text: true }, rose: { p: 'rose blackpink theme "{text}"', text: true },
  ryujin: { p: 'ryujin kpop theme "{text}"', text: true }, bts: { p: 'bts kpop theme "{text}"', text: true }, exo: { p: 'exo kpop theme "{text}"', text: true },
  logo: { p: 'professional logo "{text}"', text: true }, logo2: { p: 'professional logo "{text}"', text: true }, advancedlogo: { p: 'professional logo "{text}"', text: true },
  makelogo: { p: 'professional logo "{text}"', text: true }, createlogo: { p: 'professional logo "{text}"', text: true },
  toanime: { p: 'anime version of "{text}"', text: true }, cartoon: { p: 'cartoon version of "{text}"', text: true },
  book: { p: 'book cover design for "{text}"', text: true }, bookcover: { p: 'book cover design for "{text}"', text: true },
  // static themes (16:9, no text needed)
  cecan: { p: 'beautiful indonesian girl portrait, 4k, realistic', w: true }, cewek: { p: 'beautiful indonesian girl portrait, 4k', w: true },
  china: { p: 'beautiful chinese girl portrait, 4k', w: true }, chinese: { p: 'beautiful chinese girl portrait, 4k', w: true },
  hijab: { p: 'beautiful hijab girl portrait, 4k', w: true }, indonesia: { p: 'beautiful indonesian girl portrait, 4k', w: true }, indonesian: { p: 'beautiful indonesian girl portrait, 4k', w: true },
  japanese: { p: 'beautiful japanese girl portrait, 4k', w: true }, japan: { p: 'beautiful japanese girl portrait, 4k', w: true },
  korean: { p: 'beautiful korean girl portrait, 4k', w: true }, korea: { p: 'beautiful korean girl portrait, 4k', w: true },
  malaysia: { p: 'beautiful malaysian girl portrait, 4k', w: true }, malaysian: { p: 'beautiful malaysian girl portrait, 4k', w: true },
  thailand: { p: 'beautiful thai girl portrait, 4k', w: true }, thai: { p: 'beautiful thai girl portrait, 4k', w: true },
  vietnam: { p: 'beautiful vietnamese girl portrait, 4k', w: true }, vietnamese: { p: 'beautiful vietnamese girl portrait, 4k', w: true },
  cosplay: { p: 'anime cosplay girl, 4k', w: true }, neko2: { p: 'neko anime girl, 4k', w: true },
  cyber: { p: 'cyberpunk city night, neon, 4k', w: true }, cyberpunk: { p: 'cyberpunk city night, neon, 4k', w: true }, cybergirl: { p: 'cyberpunk girl, neon, 4k', w: true },
  hacker: { p: 'hacker wallpaper, matrix code, dark', w: true }, hackerwall: { p: 'hacker wallpaper, matrix code, dark', w: true },
  technology: { p: 'technology wallpaper, futuristic, 4k', w: true }, tech: { p: 'technology wallpaper, futuristic, 4k', w: true },
  mountain: { p: 'mountain landscape, 4k', w: true }, mountains: { p: 'mountain landscape, 4k', w: true },
  spacewall: { p: 'space galaxy wallpaper, stars, 4k', w: true }, islamic: { p: 'islamic mosque wallpaper, 4k', w: true }, islamicwall: { p: 'islamic mosque wallpaper, 4k', w: true },
  quran: { p: 'quran islamic wallpaper, 4k', w: true }, quranwall: { p: 'quran islamic wallpaper, 4k', w: true },
  freefire: { p: 'free fire game wallpaper, 4k', w: true }, ff: { p: 'free fire game wallpaper, 4k', w: true },
  gamewallpaper: { p: 'gaming wallpaper, 4k', w: true }, gamewall: { p: 'gaming wallpaper, 4k', w: true },
  pubg: { p: 'pubg game wallpaper, 4k', w: true }, pubgwall: { p: 'pubg game wallpaper, 4k', w: true },
  wallhp: { p: 'phone wallpaper, aesthetic, 4k', w: false, h: true }, phonewallpaper: { p: 'phone wallpaper, aesthetic, 4k', h: true },
  wallml: { p: 'mobile legends game wallpaper, 4k', w: true }, mobilelegends: { p: 'mobile legends game wallpaper, 4k', w: true },
  wallmlnime: { p: 'mobile legends anime wallpaper, 4k', w: true }, mlnime: { p: 'mobile legends anime wallpaper, 4k', w: true },
  city: { p: 'city night wallpaper, 4k', w: true }, night: { p: 'night sky wallpaper, 4k', w: true }, sunset: { p: 'sunset landscape wallpaper, 4k', w: true }, rain: { p: 'rain wallpaper, 4k', w: true }
};

module.exports = {
  name: 'flux',
  alias: Object.keys(STYLES).filter((k) => k !== 'flux'),
  category: 'image',
  description: 'ai image / text-logo / wallpaper generator (pollinations)',
  run: async (ctx) => {
    const key = ctx.matched || ctx.command;
    const st = STYLES[key];
    if (!st) return ctx.reply('⚠️ ' + tr(ctx, 'unknown style'));
    let prompt = st.p;
    if (st.text) {
      const t = (ctx.raw || '').trim();
      if (!t) return ctx.reply('🎨 ' + tr(ctx, 'provide text') + '\n♡ ' + ctx.prefix + key + ' <text>');
      prompt = st.p.replace('{text}', t.slice(0, 200));
    }
    const w = st.h ? 720 : (st.w ? WW : W);
    const h = st.h ? 1280 : (st.w ? WH : H);
    const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) + '?width=' + w + '&height=' + h + '&model=' + (st.model || 'flux') + '&nologo=true';
    await react(ctx, '⏳');
    try { await sendImage(ctx, url, '✨ ' + key); await react(ctx, '✅'); }
    catch (e) { console.error('[' + key + ']', e.message); await react(ctx, '❌'); ctx.reply('⚠️ ' + tr(ctx, 'image generation failed') + ': ' + e.message); }
  }
};
