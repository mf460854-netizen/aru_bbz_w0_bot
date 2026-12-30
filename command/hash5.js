const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'hash5',category:'tools',description:'hash5 tool',run:async(ctx)=>{ctx.reply(crypto.createHash('md5').update(Q(ctx)||'x').digest('hex').toUpperCase())}};
