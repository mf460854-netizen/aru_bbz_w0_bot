const crypto=require('crypto');
module.exports={name:'password',category:'tools',description:'password tool',run:async(ctx)=>{ctx.reply('🔐 '+Array.from({length:14},()=>'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%'[Math.floor(Math.random()*60)]).join(''))}};
