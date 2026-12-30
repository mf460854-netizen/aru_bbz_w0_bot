// .imagine <prompt> — AI picture (free, no key). Add "square" / "wide" / "tall" for the shape.
const axios = require('axios');
const theme = require('../lib/theme');
const { num } = require('../lib/util');

module.exports = {
  name: 'imagine',
  alias: ['aiimage', 'img2', 'draw', 'genimage'],
  category: 'ai',
  description: 'AI picture from your words',
  run: async (ctx) => {
    let prompt = (ctx.raw || '').trim();
    if (prompt.length < 3) return ctx.send({ text: theme.usageCard(`${ctx.prefix}imagine <ᴅᴇsᴄʀɪʙᴇ ᴛʜᴇ ᴘɪᴄᴛᴜʀᴇ>  (wide / tall / square)`) });
    let [w, h] = [1024, 1024];
    if (/\bwide\b/i.test(prompt)) [w, h] = [1280, 720]; else if (/\btall\b/i.test(prompt)) [w, h] = [720, 1280];
    prompt = prompt.replace(/\b(wide|tall|square)\b/gi, '').trim();
    ctx.sock.sendMessage(ctx.jid, { react: { text: '🎨', key: ctx.msg.key } }).catch(() => {});
    try {
      const seed = Math.floor(Math.random() * 1e9);
      const res = await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`, {
        params: { width: w, height: h, seed, nologo: true, model: 'flux' }, responseType: 'arraybuffer', timeout: 90000, headers: { 'User-Agent': 'Mozilla/5.0 Chrome/124 Safari/537.36' }
      });
      const buf = Buffer.from(res.data);
      if (buf.length < 5000 || /^\s*[<{]/.test(buf.subarray(0, 8).toString('latin1'))) throw new Error('no image');
      return await ctx.sock.sendMessage(ctx.jid, { image: buf, caption: theme.box('🎨 ᴀɪ ɪᴍᴀɢᴇ', [`ᴜsᴇʀ : @${num(ctx.sender)}`, `ᴘʀᴏᴍᴘᴛ : ${prompt.slice(0, 120)}`]), mentions: [ctx.sender] }, { quoted: ctx.msg });
    } catch (e) {
      console.error('[imagine]', e.message);
      return ctx.send({ text: theme.box('💥 ɪᴍᴀɢɪɴᴇ ғᴀɪʟᴇᴅ', ['ᴀɪ ᴀᴋʜᴏɴ ʙᴜsʏ 😵', 'ᴋɪᴄʜᴜᴋʜᴏɴ ᴘᴏʀᴇ ᴀʙᴀʀ ᴛʀʏ ᴋᴏʀᴏ!']) });
    }
  }
};
