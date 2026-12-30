const {D,pick}=require('../lib/fun-data3');
module.exports={name:'asteroidpick',category:'info',description:'random asteroid',run:async(ctx)=>ctx.reply(pick(D.asteroid))};
