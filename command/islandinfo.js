const {D,pick}=require('../lib/fun-data2');
module.exports={name:'islandinfo',category:'info',description:'random island',run:async(ctx)=>ctx.reply(pick(D.island))};
