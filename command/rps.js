const crypto=require('crypto');
module.exports={name:'rps',category:'tools',description:'rps tool',run:async(ctx)=>{ctx.reply(['🪨 Rock','📄 Paper','✂️ Scissors'][Math.floor(Math.random()*3)])}};
