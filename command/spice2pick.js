const {D,pick}=require('../lib/fun-data3');
module.exports={name:'spice2pick',category:'info',description:'random spice2',run:async(ctx)=>ctx.reply(pick(D.spice2))};
