const {D,pick}=require('../lib/fun-data3');
module.exports={name:'planet2pick',category:'info',description:'random planet2',run:async(ctx)=>ctx.reply(pick(D.planet2))};
