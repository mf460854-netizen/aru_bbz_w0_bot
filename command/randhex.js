const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'randhex',category:'tools',description:'randhex tool',run:async(ctx)=>{ctx.reply('#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0'))}};
