const {D,pick}=require('../lib/fun-data2');
module.exports={name:'drinkinfo',category:'info',description:'random drink',run:async(ctx)=>ctx.reply(pick(D.drink))};
