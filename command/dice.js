const crypto=require('crypto');
module.exports={name:'dice',category:'tools',description:'dice tool',run:async(ctx)=>{ctx.reply('🎲 You rolled: '+(1+Math.floor(Math.random()*6)))}};
