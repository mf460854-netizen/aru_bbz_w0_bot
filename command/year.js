const crypto=require('crypto');
module.exports={name:'year',category:'tools',description:'year tool',run:async(ctx)=>{ctx.reply(String(new Date().getFullYear()))}};
