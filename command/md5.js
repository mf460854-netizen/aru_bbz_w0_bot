const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'md5',category:'text',description:'md5 transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(crypto.createHash('md5').update(t).digest('hex')):'.md5 <text or reply>')}};
