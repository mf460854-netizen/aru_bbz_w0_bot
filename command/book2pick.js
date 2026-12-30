const {D,pick}=require('../lib/fun-data3');
module.exports={name:'book2pick',category:'info',description:'random book2',run:async(ctx)=>ctx.reply(pick(D.book2))};
