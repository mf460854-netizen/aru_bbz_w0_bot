const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'urlenc',category:'text',description:'urlenc transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(encodeURIComponent(t)):'.urlenc <text or reply>')}};
