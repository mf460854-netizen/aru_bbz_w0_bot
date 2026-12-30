const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'sha1',category:'text',description:'sha1 transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(crypto.createHash('sha1').update(t).digest('hex')):'.sha1 <text or reply>')}};
