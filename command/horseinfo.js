const {D,pick}=require('../lib/fun-data2');
module.exports={name:'horseinfo',category:'info',description:'random horse',run:async(ctx)=>ctx.reply(pick(D.horse))};
