const {D,pick}=require('../lib/fun-data2');
module.exports={name:'buildinginfo',category:'info',description:'random building',run:async(ctx)=>ctx.reply(pick(D.building))};
