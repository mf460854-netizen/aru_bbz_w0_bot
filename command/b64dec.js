const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'b64dec',category:'text',description:'b64dec transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(Buffer.from(t,'base64').toString('utf8')):'.b64dec <text or reply>')}};
