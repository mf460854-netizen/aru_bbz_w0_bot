const {D,pick}=require('../lib/fun-data3');
module.exports={name:'medalpick',category:'info',description:'random medal',run:async(ctx)=>ctx.reply(pick(D.medal))};
