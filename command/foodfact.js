const {D,pick}=require('../lib/fun-data');
module.exports={name:'foodfact',category:'fun',description:'food fact',run:async(ctx)=>ctx.reply(pick(D.foodfacts))};
