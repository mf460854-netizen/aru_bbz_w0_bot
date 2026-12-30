const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'fakephone',category:'tools',description:'fakephone tool',run:async(ctx)=>{ctx.reply('+'+Array.from({length:11},()=>Math.floor(Math.random()*10)).join(''))}};
