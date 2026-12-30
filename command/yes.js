const crypto=require('crypto');
module.exports={name:'yes',category:'tools',description:'yes tool',run:async(ctx)=>{ctx.reply(['Yes ✅','No ❌','Maybe 🤔'][Math.floor(Math.random()*3)])}};
