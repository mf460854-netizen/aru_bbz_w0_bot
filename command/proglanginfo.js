const {D,pick}=require('../lib/fun-data2');
module.exports={name:'proglanginfo',category:'info',description:'random proglang',run:async(ctx)=>ctx.reply(pick(D.proglang))};
