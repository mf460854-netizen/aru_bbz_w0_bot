const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'hashtags',category:'text',description:'hashtags transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.split(/\s+/).filter(Boolean).map(w=>'#'+w.toLowerCase().replace(/[^a-z0-9]/g,'')).join(' ')):'.hashtags <text or reply>')}};
