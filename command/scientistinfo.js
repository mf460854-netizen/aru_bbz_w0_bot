const {D,pick}=require('../lib/fun-data2');
module.exports={name:'scientistinfo',category:'info',description:'random scientist',run:async(ctx)=>ctx.reply(pick(D.scientist))};
