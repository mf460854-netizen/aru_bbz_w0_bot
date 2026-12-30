const {D,pick}=require('../lib/fun-data3');
module.exports={name:'element2pick',category:'info',description:'random element2',run:async(ctx)=>ctx.reply(pick(D.element2))};
