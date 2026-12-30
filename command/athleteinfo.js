const {D,pick}=require('../lib/fun-data2');
module.exports={name:'athleteinfo',category:'info',description:'random athlete',run:async(ctx)=>ctx.reply(pick(D.athlete))};
