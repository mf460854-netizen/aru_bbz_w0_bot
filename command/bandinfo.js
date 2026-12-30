const {D,pick}=require('../lib/fun-data2');
module.exports={name:'bandinfo',category:'info',description:'random band',run:async(ctx)=>ctx.reply(pick(D.band))};
