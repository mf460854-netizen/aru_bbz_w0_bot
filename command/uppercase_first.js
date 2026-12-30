const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'uppercase_first',category:'text',description:'uppercase_first transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.replace(/\b\w/g,c=>c.toUpperCase())):'.uppercase_first <text or reply>')}};
