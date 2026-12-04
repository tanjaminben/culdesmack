import {browser,url,shotDir} from './browser'
const b=await browser();try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'/?beta');await p.getByRole('button',{name:'Try the first return'}).click()
 await p.keyboard.down('ArrowRight');await p.waitForFunction(()=>(window as any).ncsaaBeta.world.phase==='receive');await p.keyboard.up('ArrowRight')
 await p.waitForFunction(()=>(window as any).ncsaaBeta.world.held);await p.keyboard.press('z');await p.waitForFunction(()=>(window as any).ncsaaBeta.world.phase==='done')
 await p.screenshot({path:shotDir+'/first-return.png'});const lives=await p.evaluate(()=>(window as any).ncsaaBeta.world.players.map((p:any)=>p.lives))
 await p.getByRole('button',{name:'Play the match'}).click();await p.keyboard.press('h');await p.getByRole('button',{name:'Back to play'}).click();await p.waitForFunction(()=>(window as any).ncsaaBeta.screen()==='play')
 // The first serve is held for a beat. Keys count once the court is moving.
 await p.waitForFunction(()=>(window as any).ncsaaBeta.world.elapsed>.1)
 await p.keyboard.down('d');await p.waitForTimeout(260);await p.keyboard.up('d');await p.keyboard.press('i');await p.waitForFunction(()=>(window as any).ncsaaBeta.world.players[0].stat.dodges>0)
 console.log(JSON.stringify({lives,screen:'play',arrowAndZ:true,wasdAndI:true,errors}));if(errors.length||lives[0]!==3||lives[1]!==2)process.exitCode=1
}finally{await b.close()}
