const {D,pick}=require('../lib/fun-data2');
module.exports={name:'universityinfo',category:'info',description:'random university',run:async(ctx)=>ctx.reply(pick(D.university))};
