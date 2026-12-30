const {D,pick}=require('../lib/fun-data2');
module.exports={name:'planeinfo',category:'info',description:'random plane',run:async(ctx)=>ctx.reply(pick(D.plane))};
