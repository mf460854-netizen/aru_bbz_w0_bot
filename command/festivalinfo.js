const {D,pick}=require('../lib/fun-data2');
module.exports={name:'festivalinfo',category:'info',description:'random festival',run:async(ctx)=>ctx.reply(pick(D.festival))};
