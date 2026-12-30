const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'uppercase_count',category:'text',description:'uppercase_count transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(String((t.match(/[A-Z]/g)||[]).length)):'.uppercase_count <text or reply>')}};
