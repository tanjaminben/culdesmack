import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { Match } from '../src/sim/match'
import { maple } from '../src/maple'
import { roster, gearNames } from '../src/content'
import { TIERS } from '../src/sim/bots'
import {generator,type Seat} from '../src/sim/types'
const counts=()=>({wins:0,appearances:0})
const adj=Array.from({length:4},counts), teamC=roster.map(counts),freeC=roster.map(counts),teamG=gearNames.map(counts),freeG=gearNames.map(counts)
const diagnostic=process.argv.includes('--diagnostic')
const seedOffset=diagnostic?Number(process.argv.find(v=>v.startsWith('--seed-offset='))?.split('=')[1]??0):0
if(!Number.isSafeInteger(seedOffset))throw new Error('Seed offset must be an integer')
let games=0,rallies=0,hits=0,finished=0
const seat=(char:number,gear:number,tier:number):Seat=>({char,gear,tier,bot:true})
function play(seats:Seat[],teams:boolean,seed:number){
 const w=new Match({arena:maple,seats,teams,seed:seed+seedOffset});for(let i=0;i<20000&&!w.finished;i++)w.step()
 if(!w.finished)throw Error('No result for seed '+seed)
 games++;finished++;rallies+=w.rallies.length;hits+=w.rallies.reduce((a,b)=>a+b,0);return w.winner
}
// Paired venue seeds, mirrored starting sides and identical equipment distributions.
for(let t=1;t<5;t++)for(let i=0;i<30;i++){
 const side=i%2,c=Math.floor(i/2)%12,g=Math.floor(i/2)%gearNames.length
 const seats=Array.from({length:4},(_,k)=>seat((c+Math.floor(k/2)*5)%12,(g+Math.floor(k/2)*2)%gearNames.length,k%2===side?t:t-1))
 const winner=play(seats,true,21001+t*100+Math.floor(i/2));adj[t-1].appearances++;if(winner%2===side)adj[t-1].wins++
}
// Cross over each entrant through all four starting positions in every twelve games.
// The cyclic schedule uses every character equally and every tool six times per block.
const offsets=[[0,1,4,8],[0,2,7,10],[0,3,5,9],[0,4,6,11],[0,5,8,10]]
const random=generator(1996)
function shuffle(n:number){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
for(const teams of [true,false]){
 const n=teams?60:120,cs=teams?teamC:freeC,gs=teams?teamG:freeG
 for(let block=0;block<n/12;block++){
  const chars=shuffle(roster.length),gear=shuffle(gearNames.length),row=offsets[block%offsets.length]
  for(let shift=0;shift<12;shift++){
   const seats=row.map((off,position)=>seat(chars[(shift+off)%12],gear[(shift+position*2)%8],4))
   const win=play(seats,teams,(teams?34000:46000)+block*3+Math.floor(shift/4))
   seats.forEach((p,k)=>{const won=teams?k%2===win%2:k===win;for(const cell of [cs[p.char],gs[p.gear]]){cell.appearances++;cell.wins+=Number(won)}})
  }
 }
}
const rate=(v:{wins:number;appearances:number})=>v.wins/v.appearances
const checks={difficulty:adj.every(v=>rate(v)>=.70),teams:[...teamC,...teamG].every(v=>rate(v)<=.55),ffa:[...freeC,...freeG].every(v=>rate(v)<=.30),rallies:hits/rallies>=4&&hits/rallies<=11}
const data={games,finished,rallies,hits,mean:hits/rallies,adj,teamC,freeC,teamG,freeG,checks};mkdirSync('.local',{recursive:true});writeFileSync(diagnostic?'.local/balance-diagnostic-'+seedOffset+'.json':'.local/balance.json',JSON.stringify(data,null,2))
const pct=(v:ReturnType<typeof counts>)=>(100*rate(v)).toFixed(1)+'% ('+v.wins+'/'+v.appearances+')'
const report=['## Measured 300-match series','','Maple Court, three stocks, 120-second regulation. Seed ranges and the seat crossover schedule are fixed in the harness. The adjacent test uses 30 matched-equipment team games per boundary. The Overlord sample contains 60 mixed-kit team games and 120 four-player free-for-alls. An appearance means one character slot in a played game. Each twelve-game block gives every character one game per starting position and every tool six appearances. The roster and tool orders are independently shuffled.','',...adj.map((v,k)=>'- '+TIERS[k+1]+' over '+TIERS[k]+' — '+pct(v)),'','| Entrant | 2v2 | FFA |','| --- | --- | --- |',...roster.map((v,k)=>'| '+v.first+' | '+pct(teamC[k])+' | '+pct(freeC[k])+' |'),...gearNames.map((v,k)=>'| '+v+' | '+pct(teamG[k])+' | '+pct(freeG[k])+' |'),'','Completed '+finished+'/'+games+' games. Recorded '+hits+' returns in '+rallies+' detonations, including untouched serves. Mean '+(hits/rallies).toFixed(3)+' returns per detonation.','',...Object.entries(checks).map(([k,v])=>'- '+k+' gate '+(v?'PASS':'OPEN'))].join('\n')
if(!diagnostic){const f='DECISIONS.md';writeFileSync(f,readFileSync(f,'utf8').split('## Measured 300-match series')[0].trimEnd()+'\n\n'+report+'\n')}
console.log(JSON.stringify({games,mean:hits/rallies,adj:adj.map(pct),checks,teamMax:Math.max(...teamC.concat(teamG).map(rate)),ffaMax:Math.max(...freeC.concat(freeG).map(rate))}));if(Object.values(checks).includes(false))process.exitCode=1
