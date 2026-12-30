const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'magic8',category:'tools',description:'magic8 tool',run:async(ctx)=>{ctx.reply(['🎱 It is certain','🎱 Ask again later','🎱 Don\'t count on it','🎱 Yes definitely','🎱 My reply is no','🎱 Most likely'][Math.floor(Math.random()*6)])}};
