const {D,pick}=require('../lib/fun-data2');
module.exports={name:'birdinfo',category:'info',description:'random bird',run:async(ctx)=>ctx.reply(pick(D.bird))};
