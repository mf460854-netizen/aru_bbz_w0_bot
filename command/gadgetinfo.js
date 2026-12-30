const {D,pick}=require('../lib/fun-data2');
module.exports={name:'gadgetinfo',category:'info',description:'random gadget',run:async(ctx)=>ctx.reply(pick(D.gadget))};
