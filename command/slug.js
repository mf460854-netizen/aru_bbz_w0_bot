const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'slug',category:'text',description:'slug transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')):'.slug <text or reply>')}};
