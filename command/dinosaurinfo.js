const {D,pick}=require('../lib/fun-data2');
module.exports={name:'dinosaurinfo',category:'info',description:'random dinosaur',run:async(ctx)=>ctx.reply(pick(D.dinosaur))};
