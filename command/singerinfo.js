const {D,pick}=require('../lib/fun-data2');
module.exports={name:'singerinfo',category:'info',description:'random singer',run:async(ctx)=>ctx.reply(pick(D.singer))};
