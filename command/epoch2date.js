const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'epoch2date',category:'tools',description:'epoch2date tool',run:async(ctx)=>{const n=Number(Q(ctx)||'0');const d=new Date(n*1000);ctx.reply(Number.isFinite(n)&&!isNaN(d)?d.toISOString():'⚠️ send a unix timestamp, e.g. .epoch2date 1700000000')}};
