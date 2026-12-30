const {D,pick}=require('../lib/fun-data2');
module.exports={name:'vegetableinfo',category:'info',description:'random vegetable',run:async(ctx)=>ctx.reply(pick(D.vegetable))};
