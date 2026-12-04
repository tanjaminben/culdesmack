// Headless flight audit: does the potato lap the court instead of travelling to a player?
// Plays seeded Maple Court matches (one scripted human plus three CPUs, and four CPUs) and measures every flight between contacts.
//   npx tsx scripts/circle-check.ts [games] [--strict]
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { GuidedMatch } from '../src/sim/guided'
import { maple, seats } from '../src/maple'
import { DT } from '../src/sim/types'

const games=Number(process.argv.find(v=>/^\d+$/.test(v)))||40,strict=process.argv.includes('--strict')
type Flight={mode:string;seed:number;at:number;kind:string;seconds:number;banks:number;laps:number;speed:number}
const flights:Flight[]=[]
function run(mode:'guided'|'bots',seed:number){
 const w=mode==='guided'?new GuidedMatch({arena:maple,seats:seats(false,1),seed}):new Match({arena:maple,seats:seats(true),seed})
 const open=new Map<number,{at:number;hits:number;banks:number;laps:number;rim:number;frames:number;speed:number}>()
 for(let f=0;f<60*150&&!w.finished;f++){
  if(mode==='guided'){const p=w.players[0],c=p.input;c.swing=(w as GuidedMatch).inReach&&p.recovery<=0;c.x=c.z=0}
  w.step()
  w.balls.forEach((b,i)=>{
   const s=open.get(i)
   const close=()=>{if(s&&s.frames>6)flights.push({mode,seed,at:+s.at.toFixed(2),kind:b.kind,seconds:+(s.frames*DT).toFixed(2),banks:s.banks,laps:s.laps,speed:+s.speed.toFixed(0)});open.delete(i)}
   if(!b.active){close();return}
   if(!s||b.hits!==s.hits||b.age<DT*1.5){close();open.set(i,{at:w.elapsed,hits:b.hits,banks:0,laps:0,rim:b.rimBanks,frames:1,speed:Math.hypot(b.vel.x,b.vel.z)});return}
   // A lap is a rebound whose next line misses the middle of the street by more than five metres.
   if(b.rimBanks>s.rim){s.banks++;if(Math.abs(b.pos.x*b.vel.z-b.pos.z*b.vel.x)/(Math.hypot(b.vel.x,b.vel.z)||1)>5)s.laps++}
   s.rim=b.rimBanks;s.frames++
  })
 }
}
for(let i=0;i<games;i++){run('guided',700+i);run('bots',900+i)}
const report=(mode:string)=>{const list=flights.filter(f=>f.mode===mode),n=list.length,share=(test:(f:Flight)=>boolean)=>+(list.filter(test).length/n*100).toFixed(2)
 return {flights:n,twoLapsPct:share(f=>f.laps>=2),threeLapsPct:share(f=>f.laps>=3),threeBanksPct:share(f=>f.banks>=3),looseOver2sPct:share(f=>f.seconds>=2),looseOver4sPct:share(f=>f.seconds>=4),maxLaps:Math.max(...list.map(f=>f.laps)),maxSeconds:Math.max(...list.map(f=>f.seconds))}}
const result={games:games*2,guided:report('guided'),bots:report('bots')}
console.log(JSON.stringify(result,null,1))
console.table([...flights].sort((a,b)=>b.laps-a.laps).slice(0,8))
if(strict)for(const r of [result.guided,result.bots]){assert.ok(r.twoLapsPct<.5,'too many flights lap the court twice untouched');assert.ok(r.maxLaps<=3,'a flight lapped the court more than three times')}
