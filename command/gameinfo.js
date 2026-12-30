const {D,pick}=require('../lib/fun-data2');
module.exports={name:'gameinfo',category:'info',description:'random game',run:async(ctx)=>ctx.reply(pick(D.game))};
