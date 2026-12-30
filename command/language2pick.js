const {D,pick}=require('../lib/fun-data3');
module.exports={name:'language2pick',category:'info',description:'random language2',run:async(ctx)=>ctx.reply(pick(D.language2))};
