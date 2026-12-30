const {D,pick}=require('../lib/fun-data3');
module.exports={name:'shippick',category:'info',description:'random ship',run:async(ctx)=>ctx.reply(pick(D.ship))};
