const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'randdate',category:'tools',description:'randdate tool',run:async(ctx)=>{ctx.reply(new Date(Date.now()-Math.floor(Math.random()*365*864e5)).toISOString().slice(0,10))}};
