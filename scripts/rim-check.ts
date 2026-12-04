import assert from 'node:assert/strict'
import { browser,url,shotDir } from './browser'
import {writeFileSync} from 'node:fs'
const chrome=await browser()
try{
 const page=await chrome.newPage();await page.addInitScript('globalThis.__name=fn=>fn');await page.goto(url+'/?beta&proof')
 await page.getByRole('button',{name:'Straight to match'}).click()
 const result=await page.evaluate(()=>{
  const initial=(window as any).ncsaaBeta.world,values=[]
  for(const degrees of [2,5,12]){const opts={...initial.options,arena:{...initial.arena,props:[]},seats:[{...initial.players[0].seat,bot:false}]}
   const w=new initial.constructor(opts);w.serveIn=1000;w.players[0].x=0;w.players[0].z=0
   const r=w.arena.bounds.radius-.46,a=degrees*Math.PI/180,ball=w.spawn('russet',r-.018,1.4,0,55*Math.sin(a),1,55*Math.cos(a),20)
   let phi=0,turn=0,firstInteriorStep=0,banks=0,serial=w.serial,min=r
   for(let f=1;f<=180;f++){w.step();const ang=Math.atan2(ball.pos.z,ball.pos.x),delta=Math.atan2(Math.sin(ang-phi),Math.cos(ang-phi));phi=ang;turn+=delta
    min=Math.min(min,Math.hypot(ball.pos.x,ball.pos.z));while(serial<w.serial){if(w.event(++serial).type==='bank')banks++}
    if(min<r*.65){firstInteriorStep=f;break}}
   values.push({degrees,banks,minRadius:min,secondsToInterior:firstInteriorStep?firstInteriorStep/60:null,turnsBeforeReturn:Math.abs(turn)/(2*Math.PI)})
  }return values
 })
 const baseline=process.argv.includes('--baseline');writeFileSync(shotDir+'/rim'+(baseline?'-before':'')+'.json',JSON.stringify(result,null,2))
 console.log(JSON.stringify(result));if(!baseline)for(const v of result){assert.ok(v.secondsToInterior!==null&&v.secondsToInterior<=2);assert.ok(v.turnsBeforeReturn<.6)}
}finally{await chrome.close()}
