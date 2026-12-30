const {D,pick}=require('../lib/fun-data3');
module.exports={name:'game2pick',category:'info',description:'random game2',run:async(ctx)=>ctx.reply(pick(D.game2))};
