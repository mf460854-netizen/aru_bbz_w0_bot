const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'titlecase',category:'text',description:'titlecase transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.replace(/\w\S*/g,w=>w.charAt(0).toUpperCase()+w.slice(1).toLowerCase())):'.titlecase <text or reply>')}};
