const {D,pick}=require('../lib/fun-data3');
module.exports={name:'dessert2pick',category:'info',description:'random dessert2',run:async(ctx)=>ctx.reply(pick(D.dessert2))};
