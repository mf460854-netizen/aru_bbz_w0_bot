const {D,pick}=require('../lib/fun-data2');
module.exports={name:'treeinfo',category:'info',description:'random tree',run:async(ctx)=>ctx.reply(pick(D.tree))};
