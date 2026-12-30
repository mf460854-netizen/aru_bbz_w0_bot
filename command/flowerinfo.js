const {D,pick}=require('../lib/fun-data2');
module.exports={name:'flowerinfo',category:'info',description:'random flower',run:async(ctx)=>ctx.reply(pick(D.flower))};
