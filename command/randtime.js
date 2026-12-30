const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'randtime',category:'tools',description:'randtime tool',run:async(ctx)=>{ctx.reply(Array.from({length:2},()=>String(Math.floor(Math.random()*24)).padStart(2,'0')).join(':'))}};
