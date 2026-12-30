const {D,pick}=require('../lib/fun-data2');
module.exports={name:'databaseinfo',category:'info',description:'random database',run:async(ctx)=>ctx.reply(pick(D.database))};
