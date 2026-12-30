const {D,pick}=require('../lib/fun-data2');
module.exports={name:'oceaninfo',category:'info',description:'random ocean',run:async(ctx)=>ctx.reply(pick(D.ocean))};
