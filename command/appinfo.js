const {D,pick}=require('../lib/fun-data2');
module.exports={name:'appinfo',category:'info',description:'random app',run:async(ctx)=>ctx.reply(pick(D.app))};
