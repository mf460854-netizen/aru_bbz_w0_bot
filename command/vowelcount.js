const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'vowelcount',category:'text',description:'vowelcount transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(String((t.match(/[aeiou]/gi)||[]).length)):'.vowelcount <text or reply>')}};
