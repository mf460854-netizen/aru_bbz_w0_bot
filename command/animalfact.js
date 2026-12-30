const {D,pick}=require('../lib/fun-data');
module.exports={name:'animalfact',category:'fun',description:'animal fact',run:async(ctx)=>ctx.reply(pick(D.animalfacts))};
