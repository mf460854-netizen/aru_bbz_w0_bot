const {D,pick}=require('../lib/fun-data2');
module.exports={name:'dessertinfo',category:'info',description:'random dessert',run:async(ctx)=>ctx.reply(pick(D.dessert))};
