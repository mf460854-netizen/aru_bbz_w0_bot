const {D,pick}=require('../lib/fun-data2');
module.exports={name:'authorinfo',category:'info',description:'random author',run:async(ctx)=>ctx.reply(pick(D.author))};
