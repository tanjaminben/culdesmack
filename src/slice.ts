import { seats,maple } from './maple'
import { DT } from './sim/types'
import { Match } from './sim/match'
import { Field } from './view/field'
import { Sound } from './sound'
import './beta.css'
export function startSlice(){
 const ui=document.getElementById('ui')!;ui.innerHTML='<div class="markers"></div><section class="bench betahud"><small>CHANNEL 06 SPORTS &nbsp; ● LIVE</small><h1>CUL-DE-SMACK</h1><span id="score"></span><p id="call">LAST HITTER SAFE</p><button id="rematch">Rematch</button></section><aside class="betakeys"><b>MAPLE COURT</b> &nbsp; P1 + 3 CPU &nbsp; | &nbsp; WASD move · Hold & release Space to bat · K bunt · Shift dash</aside>'
 const sound=new Sound(),field=new Field(document.querySelector('canvas')!,document.querySelector('.markers')!),keys=new Set<string>()
 let world:Match,serial=0,seed=96,acc=0,last=0,hit=false,bunt=false,dash=false
 function start(){world=new Match({arena:maple,seats:seats(),seed:seed++});field.load(world);serial=0;acc=0;Object.assign(window,{ncsaaSlice:world})}
 start();document.getElementById('rematch')!.onclick=()=>{sound.open();start()}
 addEventListener('keydown',e=>{sound.open();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyK')bunt=true;if(e.code==='ShiftLeft')dash=true})
 addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')hit=true})
 const score=document.getElementById('score')!,call=document.getElementById('call')!
 function frame(now:number){const dt=Math.min(.1,(now-(last||now))/1000);last=now;acc+=dt
   while(acc>=DT){const p=world.players[0].input;p.x=+keys.has('KeyD')-+keys.has('KeyA');p.z=+keys.has('KeyS')-+keys.has('KeyW');p.swing=hit;p.bunt=bunt;p.dash=dash;p.hold=keys.has('Space');const free=world.freeze<=0;world.step();if(free)hit=bunt=dash=false;acc-=DT}
   while(serial<world.serial){const e=world.event(++serial);sound.event(e);if(['hit','crit','bunt'].includes(e.type))call.textContent='P'+(e.who+1)+' SAFE · '+e.value+' MPH';if(e.type==='violation')call.textContent='HOA VIOLATION #742 · $450 FINE';if(e.type==='end')call.textContent='WINNER / PLAYER '+(world.winner+1)}
   score.textContent=world.players.map(p=>'P'+(p.id+1)+' '+p.lives).join('  /  ');field.render(world,acc/DT,dt);requestAnimationFrame(frame)
 }requestAnimationFrame(frame)
}
