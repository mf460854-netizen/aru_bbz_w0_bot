const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'dice20',category:'tools',description:'dice20 tool',run:async(ctx)=>{ctx.reply('🎲 '+(1+Math.floor(Math.random()*20)))}};
