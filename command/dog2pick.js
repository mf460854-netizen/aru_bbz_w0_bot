const {D,pick}=require('../lib/fun-data3');
module.exports={name:'dog2pick',category:'info',description:'random dog2',run:async(ctx)=>ctx.reply(pick(D.dog2))};
