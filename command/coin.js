const crypto=require('crypto');
module.exports={name:'coin',category:'tools',description:'coin tool',run:async(ctx)=>{ctx.reply(Math.random()<0.5?'🪙 Heads':'🪙 Tails')}};
