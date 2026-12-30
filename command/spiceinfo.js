const {D,pick}=require('../lib/fun-data2');
module.exports={name:'spiceinfo',category:'info',description:'random spice',run:async(ctx)=>ctx.reply(pick(D.spice))};
