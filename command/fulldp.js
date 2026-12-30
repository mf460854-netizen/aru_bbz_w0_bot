// .fulldp [ratio]  — reply to a photo: fits the WHOLE picture into a square DP (nothing cropped off), by padding
// the empty space with a blurred copy of the same photo, then sets it as the connected number's profile picture.
//   .fulldp            auto-detects portrait / landscape from the photo itself
//   .fulldp 16:9       pads the image as if it were a 16:9 landscape photo before squaring it
//   .fulldp 9:16       pads the image as if it were a 9:16 portrait photo before squaring it
// WhatsApp itself only ever shows a SQUARE profile photo, so "full" here means "fully visible, not cropped".
const sharp = require('sharp');
const perm = require('../lib/perm');
const theme = require('../lib/theme');
const media = require('../lib/media');
const { sc, num } = require('../lib/util');
const selfJid = (sock) => {
  const id = sock.user?.id || sock.user?.lid || sock.authState?.creds?.me?.id;
  return id ? num(id) + '@s.whatsapp.net' : '';
};

module.exports = {
  name: 'fulldp',
  alias: ['squaredp', 'nocropdp'],
  category: 'tools',
  description: 'fit a whole photo (no crop) into your profile picture — reply to a photo',
  run: async (ctx) => {
    let f = await media.fromMessage(ctx.msg.message); if (!f || !['image', 'document'].includes(f.type)) f = await media.downloadQuoted(ctx.sock, ctx.msg);
    if (!f || (f.type !== 'image' && !(f.type === 'document' && /^image\//i.test(f.mimetype || '')))) return ctx.reply(theme.usageCard(ctx.prefix + 'fulldp [16:9|9:16|4:5|1:1]\n' + sc('reply to a photo or image document')));
    const m = (ctx.raw.trim().match(/^(\d+)\s*:\s*(\d+)$/));
    // Normalize camera orientation before measuring. Without this, tall phone
    // photos may be measured in the wrong direction and WhatsApp crops them.
    const source = sharp(f.buffer).rotate();
    const normalized = await source.toBuffer();
    const meta = await sharp(normalized).metadata();
    let targetW = meta.width, targetH = meta.height;
    if (m) { const rw = Number(m[1]), rh = Number(m[2]); if (rw > 0 && rh > 0) { if (meta.width >= meta.height) { targetW = meta.width; targetH = Math.round(meta.width * rh / rw); } else { targetH = meta.height; targetW = Math.round(meta.height * rw / rh); } } }
    // WhatsApp profile photos are square; keep the whole source visible, but avoid processing
    // a 10k+ long image at native resolution, which can stall the bot and the connection.
    const side = Math.min(1080, Math.max(720, Math.max(targetW, targetH, meta.width, meta.height)));
    const bg = await sharp(normalized).resize(side, side, { fit: 'cover' }).blur(42).modulate({ brightness: 0.55 }).flatten({ background: '#070b16' }).toBuffer();
    const fg = await sharp(normalized).resize(side, side, { fit: 'inside', withoutEnlargement: false }).flatten({ background: '#070b16' }).toBuffer();
    const fgMeta = await sharp(fg).metadata();
    const out = await sharp(bg).composite([{ input: fg, left: Math.round((side - fgMeta.width) / 2), top: Math.round((side - fgMeta.height) / 2) }]).jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toBuffer();
    try {
      const self = selfJid(ctx.sock);
      if (!self) throw new Error('connected account id is unavailable');
      await ctx.sock.updateProfilePicture(self, out);
      return ctx.sock.sendMessage(ctx.jid, { image: out, caption: '✅ ' + sc('profile picture updated — full photo, nothing cropped') }, { quoted: ctx.msg });
    } catch (e) { return ctx.sock.sendMessage(ctx.jid, { image: out, caption: '❌ ' + sc('could not set as dp') + ': ' + String(e.message).slice(0, 100) }, { quoted: ctx.msg }); }
  }
};
