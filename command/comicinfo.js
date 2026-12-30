const {D,pick}=require('../lib/fun-data2');
module.exports={name:'comicinfo',category:'info',description:'random comic',run:async(ctx)=>ctx.reply(pick(D.comic))};
