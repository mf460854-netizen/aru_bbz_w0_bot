const {D,pick}=require('../lib/fun-data2');
module.exports={name:'constellationinfo',category:'info',description:'random constellation',run:async(ctx)=>ctx.reply(pick(D.constellation))};
