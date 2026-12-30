const {D,pick}=require('../lib/fun-data2');
module.exports={name:'holidayinfo',category:'info',description:'random holiday',run:async(ctx)=>ctx.reply(pick(D.holiday))};
