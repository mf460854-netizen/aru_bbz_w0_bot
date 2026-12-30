const {D,pick}=require('../lib/fun-data2');
module.exports={name:'algorithminfo',category:'info',description:'random algorithm',run:async(ctx)=>ctx.reply(pick(D.algorithm))};
