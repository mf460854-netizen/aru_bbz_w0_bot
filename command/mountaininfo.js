const {D,pick}=require('../lib/fun-data2');
module.exports={name:'mountaininfo',category:'info',description:'random mountain',run:async(ctx)=>ctx.reply(pick(D.mountain))};
