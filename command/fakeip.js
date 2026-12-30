const crypto=require('crypto');
module.exports={name:'fakeip',category:'tools',description:'fakeip tool',run:async(ctx)=>{ctx.reply('🌐 '+Array.from({length:4},()=>Math.floor(Math.random()*255)).join('.'))}};
