const {D,pick}=require('../lib/fun-data3');
module.exports={name:'songpick',category:'info',description:'random song',run:async(ctx)=>ctx.reply(pick(D.song))};
