const {D,pick}=require('../lib/fun-data2');
module.exports={name:'bookinfo',category:'info',description:'random book',run:async(ctx)=>ctx.reply(pick(D.book))};
