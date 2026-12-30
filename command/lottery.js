const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'lottery',category:'tools',description:'lottery tool',run:async(ctx)=>{ctx.reply('🎰 Your lucky number: '+Array.from({length:6},()=>Math.floor(Math.random()*49)+1).join('-'))}};
