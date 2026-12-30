const {D,pick}=require('../lib/fun-data');
module.exports={name:'dare',category:'fun',description:'dare',run:async(ctx)=>ctx.reply(pick(D.dares))};
