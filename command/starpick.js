const {D,pick}=require('../lib/fun-data3');
module.exports={name:'starpick',category:'info',description:'random star',run:async(ctx)=>ctx.reply(pick(D.star))};
