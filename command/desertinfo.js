const {D,pick}=require('../lib/fun-data2');
module.exports={name:'desertinfo',category:'info',description:'random desert',run:async(ctx)=>ctx.reply(pick(D.desert))};
