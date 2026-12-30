const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'base32',category:'tools',description:'base32 tool',run:async(ctx)=>{ctx.reply((Q(ctx)||'x').split('').map(c=>c.charCodeAt(0).toString(32).padStart(2,'0')).join(''))}};
