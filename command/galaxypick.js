const {D,pick}=require('../lib/fun-data3');
module.exports={name:'galaxypick',category:'info',description:'random galaxy',run:async(ctx)=>ctx.reply(pick(D.galaxy))};
