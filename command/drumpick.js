const {D,pick}=require('../lib/fun-data3');
module.exports={name:'drumpick',category:'info',description:'random drum',run:async(ctx)=>ctx.reply(pick(D.drum))};
