const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'a1z26',category:'text',description:'a1z26 transform',run:async(ctx)=>{const t=Q(ctx);return ctx.reply(t?(t.toLowerCase().split('').map(c=>/[a-z]/.test(c)?(c.charCodeAt(0)-96):c).join(' ')):'.a1z26 <text or reply>')}};
