const {D,pick}=require('../lib/fun-data2');
module.exports={name:'elementinfo',category:'info',description:'random element',run:async(ctx)=>ctx.reply(pick(D.element))};
