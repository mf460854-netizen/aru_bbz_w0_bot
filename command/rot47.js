const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'rot47',category:'text',description:'rot47 transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.split('').map(c=>{const n=c.charCodeAt(0);return n>=33&&n<=126?String.fromCharCode(33+((n-33+47)%94)):c}).join('')):'.rot47 <text or reply>')}};
