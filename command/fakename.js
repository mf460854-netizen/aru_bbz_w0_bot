const crypto=require('crypto');
const Q=ctx=>{let t=(ctx.raw||'').trim();if(!t&&ctx.msg){const q=ctx.msg.message&&ctx.msg.message.contextInfo&&ctx.msg.message.contextInfo.quotedMessage;if(q)t=((q.conversation)||(q.extendedTextMessage&&q.extendedTextMessage.text)||'').trim();}return t;};
module.exports={name:'fakename',category:'tools',description:'fakename tool',run:async(ctx)=>{ctx.reply(['Alex','Sam','Jordan','Taylor','Morgan'][Math.floor(Math.random()*5)]+' '+['Smith','Lee','Brown','Kim','Garcia'][Math.floor(Math.random()*5)])}};
