const {D,pick}=require('../lib/fun-data3');
module.exports={name:'dinosaur2pick',category:'info',description:'random dinosaur2',run:async(ctx)=>ctx.reply(pick(D.dinosaur2))};
