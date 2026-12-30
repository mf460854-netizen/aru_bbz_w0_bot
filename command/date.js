const crypto=require('crypto');
module.exports={name:'date',category:'tools',description:'date tool',run:async(ctx)=>{ctx.reply(new Date().toString())}};
