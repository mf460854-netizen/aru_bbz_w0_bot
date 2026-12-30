const {D,pick}=require('../lib/fun-data2');
module.exports={name:'colorinfo',category:'info',description:'random color',run:async(ctx)=>ctx.reply(pick(D.color))};
