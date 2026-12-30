const {D,pick}=require('../lib/fun-data3');
module.exports={name:'cloudpick',category:'info',description:'random cloud',run:async(ctx)=>ctx.reply(pick(D.cloud))};
