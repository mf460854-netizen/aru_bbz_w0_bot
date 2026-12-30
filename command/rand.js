const crypto=require('crypto');
module.exports={name:'rand',category:'tools',description:'rand tool',run:async(ctx)=>{const a=(ctx.raw||'').split(/\s+/).map(Number).filter(n=>!isNaN(n));ctx.reply(a.length===2?String(Math.floor(a[0]+Math.random()*(a[1]-a[0]+1))):'.rand <min> <max>')}};
