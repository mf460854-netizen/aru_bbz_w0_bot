const {D,pick}=require('../lib/fun-data3');
module.exports={name:'trainpick',category:'info',description:'random train',run:async(ctx)=>ctx.reply(pick(D.train))};
