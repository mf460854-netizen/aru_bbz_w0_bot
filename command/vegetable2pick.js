const {D,pick}=require('../lib/fun-data3');
module.exports={name:'vegetable2pick',category:'info',description:'random vegetable2',run:async(ctx)=>ctx.reply(pick(D.vegetable2))};
