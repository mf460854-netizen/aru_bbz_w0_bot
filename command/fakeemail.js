const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'fakeemail',category:'tools',description:'fakeemail tool',run:async(ctx)=>{ctx.reply('user'+Math.floor(Math.random()*9999)+'@'+['gmail','yahoo','outlook'][Math.floor(Math.random()*3)]+'.com')}};
