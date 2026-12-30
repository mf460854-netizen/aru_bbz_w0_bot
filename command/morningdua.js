const {D,pick}=require('../lib/fun-data');
module.exports={name:'morningdua',category:'islamic',description:'morning dua',run:async(ctx)=>ctx.reply(pick(D.morningdua))};
