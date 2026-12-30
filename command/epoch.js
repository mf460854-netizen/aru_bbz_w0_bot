const crypto=require('crypto');
module.exports={name:'epoch',category:'tools',description:'epoch tool',run:async(ctx)=>{ctx.reply(String(Date.now()))}};
