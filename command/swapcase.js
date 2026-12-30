const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'swapcase',category:'text',description:'swapcase transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.split('').map(c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()).join('')):'.swapcase <text or reply>')}};
