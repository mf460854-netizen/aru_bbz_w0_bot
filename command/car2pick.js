const {D,pick}=require('../lib/fun-data3');
module.exports={name:'car2pick',category:'info',description:'random car2',run:async(ctx)=>ctx.reply(pick(D.car2))};
