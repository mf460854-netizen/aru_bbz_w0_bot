const {D,pick}=require('../lib/fun-data');
module.exports={name:'dua',category:'islamic',description:'a dua',run:async(ctx)=>ctx.reply(pick(D.dua))};
