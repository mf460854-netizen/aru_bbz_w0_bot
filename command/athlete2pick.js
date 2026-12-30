const {D,pick}=require('../lib/fun-data3');
module.exports={name:'athlete2pick',category:'info',description:'random athlete2',run:async(ctx)=>ctx.reply(pick(D.athlete2))};
