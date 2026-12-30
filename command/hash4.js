const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'hash4',category:'tools',description:'hash4 tool',run:async(ctx)=>{ctx.reply(crypto.createHash('sha512').update(Q(ctx)||'x').digest('hex'))}};
