import { arenas } from '../src/content'
import { createWorld,BattingCage,LaunchDay,YardSale } from '../src/sim/modes'
import { Brain } from '../src/sim/bots'
import { command } from '../src/sim/types'
import { seats } from '../src/maple'
export function launchInput(w:LaunchDay,policy:number){
 const c=w.players[0].input;c.swing=!w.airborne&&w.meter>(w.beat===0?[.18,.46,.67,.88][policy%4]:.97);c.hold=false;c.x=0
 if(!w.airborne)return;const b=w.balls[0];c.hold=b.vel.y>0||b.pos.y<13;const goal=w.props.filter(q=>q.alive&&q.def.prefab==='grill'&&q.z<b.pos.z).sort((a,b)=>b.z-a.z)[0]
 if(goal){const delta=b.pos.z-goal.z,eta=delta/Math.max(1,-b.vel.z);c.x=Math.max(-1,Math.min(1,(goal.x-b.pos.x)*.7));if(eta<2.2&&b.pos.y>12)c.hold=false;if(policy>3&&b.pos.y>20)c.hold=false}
}
export function cageInput(w:BattingCage,streakLimit=14){
 const p=w.players[0],c=p.input;c.swing=c.bunt=false;c.x=c.z=c.aimX=c.aimZ=0
 if(w.best>=streakLimit){c.aimX=0;c.aimZ=1}
 for(const b of w.balls)if(b.active&&b.owner<0&&b.vel.z>0){const t=(p.z-b.pos.z)/b.vel.z;if(t<=.046&&t>=-.06&&p.recovery<=0){if(w.best>=streakLimit)c.bunt=true;else c.swing=true;break}}
}
export function controller(w:YardSale,brain:Brain){
 const p=w.players[0];brain.apply(p,w.frame%3===0,w)
}
export function scenarioRun(){
 const launches=[];for(let policy=0;policy<8;policy++){const w=createWorld({arena:arenas[6],seats:seats().slice(0,1),seed:1996}) as LaunchDay
 for(let i=0;i<14000&&!w.finished;i++){launchInput(w,policy);w.step()}launches.push({policy,yards:w.yards,grills:w.boosts,score:w.score,finished:w.finished})}
 const cage=createWorld({arena:arenas[13],seats:seats().slice(0,1),seed:98}) as BattingCage
 for(let n=0;n<30000&&!cage.finished;n++){cageInput(cage);cage.step()}
 const yards=[];for(const tier of [3,4]){let first=-1,wins=0,total=0;for(let seed=1;seed<=12;seed++){const y=createWorld({arena:arenas[9],seats:seats(false,tier),seed}) as YardSale,brain=new Brain()
  for(let n=0;n<20000&&!y.finished;n++){controller(y,brain);y.step()}if(!y.finished)throw Error('Yard Sale did not finish');total++;if(y.winner===0){wins++;if(first<0)first=seed}}
  yards.push({tier,wins,total,first})}
 console.log(JSON.stringify({launches,cage:{pitches:cage.pitches,combo:cage.best,bonus:cage.bonus,points:cage.score,clock:cage.timer,garage:cage.garage,finished:cage.finished},yards},null,2))
}
if(process.argv[1]?.endsWith('scenarios.ts'))scenarioRun()
