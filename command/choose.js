const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'choose',category:'tools',description:'choose tool',run:async(ctx)=>{(()=>{const a=(Q(ctx)||'').split(/\s+/).filter(Boolean);ctx.reply(a.length?a[Math.floor(Math.random()*a.length)]:'.choose a b c')})()}};
