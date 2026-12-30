const config=require('../config');
module.exports={name:'faq',category:'info',description:'faq',run:async(ctx)=>{ctx.reply('❓ FAQ:\nQ: How to pair? A: /pair <number>\nQ: Customize? A: Customize Panel bot\nQ: Prefix? A: '+config.prefix)}};
