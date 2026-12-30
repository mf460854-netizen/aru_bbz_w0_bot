const {D,pick}=require('../lib/fun-data2');
module.exports={name:'planetinfo',category:'info',description:'random planet',run:async(ctx)=>ctx.reply(pick(D.planet))};
