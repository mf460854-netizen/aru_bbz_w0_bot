const config=require('../config');
module.exports={name:'dev',category:'info',description:'dev',run:async(ctx)=>{ctx.reply('👨‍💻 Dev: '+(config.owner.username?'@'+config.owner.username:config.owner.display))}};
