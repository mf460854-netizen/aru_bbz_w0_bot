const crypto=require('crypto');
module.exports={name:'uuid',category:'tools',description:'uuid tool',run:async(ctx)=>{ctx.reply(crypto.randomUUID())}};
