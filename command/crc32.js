const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'crc32',category:'tools',description:'crc32 tool',run:async(ctx)=>{ctx.reply('0x'+(require('zlib').crc32(t=Q(ctx)||'x')).toString(16))}};
