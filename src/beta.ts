import { Field } from './view/field'
import { ToolStrip } from './view/toolstrip'
import { COLORS } from './view/cast'
import { Sound } from './sound'
import { activeBoosts } from './sim/pickups'
import { DT,mph } from './sim/types'
import { Match } from './sim/match'
import { Lesson } from './sim/lesson'
import { GuidedMatch,ShotLab } from './sim/guided'
import { maple,seats } from './maple'
import { TouchPad,touchPlay } from './touch'
import { tools as toolData } from './content'
import { roster } from './content'
import { face } from './view/portraits'
import { hearts,icon,stat } from './ui/icons'
import './betaplay.css'

type Screen='intro'|'lesson'|'drill'|'play'|'pause'|'end'
const TOOLS=[0,6,2,7]
const stored=<V>(key:string,fallback:V):V=>{try{const v=localStorage.getItem(key);return v===null?fallback:JSON.parse(v) as V}catch{return fallback}}
const store=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}}

export function startBeta(){
 const query=new URLSearchParams(location.search),ui=document.getElementById('ui')!
 ui.innerHTML='<div class="markers"></div><div id="beta-desk"></div>';const panel=document.getElementById('beta-desk')!
 const field=new Field(document.querySelector('canvas')!,document.querySelector('.markers')!),audio=new Sound(),keys=new Set<string>(),taps=new Set<string>()
 const touch=touchPlay(),pad=touch?new TouchPad(ui):undefined,strip=new ToolStrip(TOOLS)
 // On touch the tags name the on-screen buttons. On a keyboard they name the arrow-hand keys.
 const K=touch?{swing:'',bunt:'',swingWord:'SWING',buntWord:'BUNT'}:{swing:'Z',bunt:'X',swingWord:'Z',buntWord:'X'}
 const classic=query.get('cue')==='classic';field.cue=classic?'classic':'rally';panel.classList.toggle('touch',touch)
 const swingKeys=['KeyJ','KeyZ','Space'],playing=()=>screen==='play'||screen==='lesson'||screen==='drill'
 let world:Match=new Lesson(),screen:Screen='intro',previous:'lesson'|'drill'|'play'='play',last=0,acc=0,serial=0,seed=1996,phase='',msg='',until=0,wall=0
 let gear=stored('ncsaa.exhibition.tool',0);if(!TOOLS.includes(gear))gear=0
 // The serve beat holds the first serve so a new player can find P1 and the ring before anything moves.
 let hold=0,matches=0,endAt=0,stocks='',returns=0
 const hurt=new Set<number>(),learned=stored('ncsaa.exhibition.learned',{flick:0,bunt:0}),shown={flick:0,bunt:0}
 const veteran=stored('ncsaa.exhibition.played',false)

 const btn=(id:string,t:string,kind='secondary')=>`<button class="btn ${kind}" data-beta="${id}">${t}</button>`
 const toolStats=()=>{const t=toolData[gear];return stat('Power',t.power/5)+stat('Reach',t.reach/5)+stat('Speed',t.speed/5)}
 const tools=()=>`<span class="label">Your tool</span><div class="toolstrip" role="group" aria-label="Your tool"><div class="toolslot"></div><div class="toolbtns">${TOOLS.map(i=>`<button data-tool="${i}" aria-pressed="${i===gear}" title="${toolData[i].name}">${toolData[i].short}</button>`).join('')}</div></div><div class="toolstats" id="tool-stats">${toolStats()}</div>`
 const mount=()=>{panel.querySelector('.toolslot')?.append(strip.canvas)}
 // One row of key caps on a keyboard, and the three thumb buttons by name on touch.
 const controls=()=>'<div class="keyrow">'+(touch?`<span>${icon('touch')}Move</span><span>${icon('bat')}Swing</span><span>${icon('bunt')}Bunt</span><span>${icon('bolt')}Dash</span>`:'<span><span class="arrows"><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></span>Move</span><span><kbd>Z</kbd>Swing</span><span><kbd>X</kbd>Bunt</span><span><kbd>V</kbd>Dash</span>')+'</div>'
 const load=(w:Match)=>{world=w;world.players[0].seat.gear=gear;field.load(world);field.keys=[{swing:K.swing,bunt:K.bunt}];serial=0;acc=0;phase='';msg='';until=0;hold=0;endAt=0;stocks='';returns=0;hurt.clear();keys.clear();taps.clear()
  Object.assign(window,{ncsaaBeta:{world,screen:()=>screen,...(query.has('proof')?{field}:{})}})}
 const show=(next:Screen)=>{screen=next;panel.dataset.screen=next;pad?.show(playing())}

 const intro=()=>{load(new Lesson());show('intro')
  const first=veteran?btn('play',icon('play')+'Play the match','primary big'):btn('learn',icon('play')+'Try the first return','primary big'),second=veteran?btn('learn','Try the first return','secondary small'):btn('play','Straight to match','secondary small')
  panel.innerHTML=`<section class="betacard panel"><h1 class="logo">CUL-DE-<em>SMACK</em></h1><p>One ticking potato. <b>The last hitter is safe.</b> Everyone else in the blast loses a heart.</p>${controls()}${tools()}<div class="betabuttons">${first}<div class="row">${second}${btn('drill','Practice swing &amp; bunt','secondary small')}</div></div></section>`;mount();panel.querySelector<HTMLElement>('.betabuttons button')?.focus({preventScroll:true})}
 const header=()=>'<div class="hud-brand"><b>06</b><span>MAPLE COURT</span></div>'
 const hud=()=>{panel.innerHTML=header()+'<div class="chips" id="beta-score"></div><div id="beta-prompt"></div>'+(classic?'<div id="beta-safe" class="hud-pill"></div>':`<div id="beta-safe" class="hud-pill" hidden><span>${icon('timer')}<b id="beta-fuse"></b></span><span>${icon('speed')}<b id="beta-mph"></b><small>MPH</small></span></div>`)+'<div id="beta-boost" hidden></div>'+(touch?`<button class="btn round secondary betapause" data-beta="help" aria-label="Pause and rules">${icon('pause')}</button>`:'<div class="betafooter"><div class="keyrow"><span><kbd>Z</kbd>Swing</span><span><kbd>X</kbd>Bunt</span><span><kbd>V</kbd>Dash</span></div>'+btn('help',icon('book')+'Rules <kbd>H</kbd>','secondary small')+'</div>')}
 function learn(){load(new Lesson());show('lesson');hud();update()}
 function play(){load(new GuidedMatch({arena:maple,seats:seats(false,1),seed:++seed}));show('play');hud()
  if(!query.has('proof')||query.has('beat'))hold=matches++?.9:1.9
  if(!veteran)store('ncsaa.exhibition.played',true);update()}
 function drill(){load(new ShotLab({arena:maple,seats:seats().slice(0,2),seed:1996}));show('drill');hud();update()}
 function pause(){if(!playing())return;previous=screen as typeof previous;show('pause');keys.clear();taps.clear()
  panel.innerHTML=`<section class="betacard panel"><span class="badge">${icon('pause')}Time out</span><h2>Keep the last hit</h2><ul class="rules"><li>${icon('flame')}<span>The last hitter is safe. Everyone else in the red ring loses a heart.</span></li><li>${icon('bat')}<span>Swing when the potato enters your ring. Hold, then release, to flick it at a rival.</span></li><li>${icon('bunt')}<span>Bunt drops it short. Dash covers ground.</span></li><li>${icon('star')}<span>Pickups: Big Swing seats a rival, Energy Drink speeds you up, Oven Mitt blocks one blast.</span></li></ul>${controls()}${tools()}<div class="betabuttons">${btn('resume',icon('play')+'Back to play','primary big')}<div class="row">${btn('drill','Practice swing &amp; bunt','secondary small')}${btn('learn','Practice return','secondary small')}</div>${btn('play',icon('restart')+'Restart match','secondary small')}</div></section>`;mount();panel.querySelector<HTMLElement>('.betabuttons button')?.focus({preventScroll:true})}
 function finish(){show('end');const you=world.winner===0,champ=world.players[world.winner]??world.players[0]
  panel.innerHTML=`<section class="betacard panel"><span class="badge">${icon('trophy')}Final</span><div class="winner" style="--c:${COLORS[champ.id]}">${face(champ.seat.char)}<h2>${you?'You win the court':roster[champ.seat.char].first+' wins the court'}</h2></div><p><b>${world.topRally}</b> hits in the longest rally.</p><div class="betabuttons">${btn('play',icon('restart')+'Rematch','primary big')}${btn('learn','Practice return')}</div></section>`;panel.querySelector('button')?.focus()}

 // A shot hint rides the player's own tag, and only when the shot is useful right now.
 function hint(){
  const p=world.players[0];field.hints[0]=''
  if(classic||!(world instanceof GuidedMatch)||!p.alive||!world.incoming||p.flickReady)return
  const b=world.balls.find(v=>v.active);let near=Infinity;for(const v of world.players)if(v!==p&&v.alive)near=Math.min(near,Math.hypot(v.x-p.x,v.z-p.z))
  // `shown` counts seconds on screen, so a hint that is not landing stops asking.
  if(learned.flick<2&&shown.flick<6&&returns>=2&&near<7.5)field.hints[0]='flick'
  else if(learned.bunt<2&&shown.bunt<6&&returns>=4&&near<4.8&&!!b&&b.fuse<3)field.hints[0]='bunt'
 }
 function update(){if(!playing())return;const p=world.players[0],b=world.balls.find(b=>b.active),pr=document.getElementById('beta-prompt')!,st=document.getElementById('beta-score')!,safe=document.getElementById('beta-safe')!
  const powers=document.getElementById('beta-boost')!;powers.textContent=activeBoosts(p);powers.hidden=!powers.textContent
  // Lost hearts stay on the board as hollow ones, and the chip that just lost one flashes.
  const key=world.players.map(v=>v.lives).join()+[...hurt].join();if(key!==stocks){stocks=key;st.innerHTML=world.players.map(v=>`<span class="pchip${hurt.has(v.id)?' hit':''}${v.lives<=0?' out':''}" style="--c:${COLORS[v.id]}">${face(v.seat.char)}<b>P${v.id+1}</b>${v.lives>0?hearts(v.lives):'<small>OUT</small>'}</span>`).join('');hurt.clear()}
  const fuse=document.getElementById('beta-fuse'),speed=document.getElementById('beta-mph')
  if(classic||!fuse||!speed)safe.textContent=!b?'':(b.owner===0?'YOU ARE SAFE':b.owner<0?'OPEN SERVE':'P'+(b.owner+1)+' IS SAFE')+'  ·  '+Math.max(0,b.fuse).toFixed(1)+'s  ·  '+mph(b.speed)+' MPH'
  else{safe.hidden=!b;if(b){fuse.textContent=Math.max(0,b.fuse).toFixed(1)+'s';speed.textContent=String(mph(b.speed))}}
  if(world instanceof ShotLab){safe.hidden=false;safe.textContent='OPEN PRACTICE';const k=world.lastShot,dizzy=world.players[1]?.dizzy>0,charged=p.flickReady,sig=String(k)+world.shotCount+dizzy+charged
   if(phase!==sig){phase=sig;pr.innerHTML='<small>SHOT PRACTICE</small><strong>'+(dizzy?'Clean flick · rival seated':charged?'Charged · release swing':k==='bunt'?'Short tap · the bat stays level':k==='swing'?'Drive · swing across the body':'Try a swing or a soft bunt')+'</strong><span>'+(touch?'SWING drives · BUNT taps short<br>Hold SWING ¼ second, then release to flick.':'Z/J drives · X/K taps short<br>Hold Z or J ¼ second, then release to flick.')+'</span>'+btn('play',icon('play')+'Play the match','primary small')}return}
  if(world instanceof Lesson){const current=world.phase;if(current===phase)return;phase=current
   if(current==='walk'){pr.innerHTML='<small>FIRST RETURN &nbsp; 1 / 3</small><strong>Move to the gold ring</strong><span>'+(touch?'Drag the left stick.':'Press → or D.')+' You’re P1 in orange.</span>';field.rings[0].visible=true}
   if(current==='receive')pr.innerHTML='<small>FIRST RETURN &nbsp; 2 / 3</small><strong>'+(touch?'Tap SWING':'Tap Z or J to swing')+'</strong><span>The practice serve waits for you.</span>'
   if(current==='safe')pr.innerHTML='<small>FIRST RETURN &nbsp; 3 / 3</small><strong>You hit it last. You’re safe.</strong><span>Watch the other neighbor’s hearts.</span>'
   if(current==='done')pr.innerHTML=`<small>RULING / P2 LOSES A HEART</small><strong>That’s Hot Potato.</strong>${btn('play',icon('play')+'Play the match','primary')}${btn('drill','Practice swing &amp; bunt','secondary small')}`
   return}
  const text=hold>0?(matches>1?'<strong>Serve to you</strong>':'<small>FIRST SERVE</small><strong>Swing when it enters your ring</strong>'):wall<until?`<strong>${msg}</strong>`:!p.alive?'<strong>You’re out.</strong>'+btn('play',icon('restart')+'Play again','primary small'):classic&&p.flickReady?'<strong>FLICK READY · RELEASE</strong>':classic&&world instanceof GuidedMatch&&world.incoming?(world.inReach?'<strong>SWING NOW · Z / J</strong>':'<small>NEXT RETURN</small><strong>Coming to you</strong>'):''
  if(text!==phase){phase=text;pr.innerHTML=text;pr.dataset.beat=String(hold>0)}
  if(world.finished&&!endAt)endAt=wall+(classic?0:1.25)
  if(endAt&&wall>=endAt)finish()
 }
 function events(){
  while(serial<world.serial){const e=world.event(++serial),mine=e.who===0;audio.event(e,world.players[e.who]?.seat.gear??0)
   if(e.type==='violation')hurt.add(e.who)
   if(mine&&['hit','crit','bunt'].includes(e.type))returns++
   if(mine&&e.type==='flick'){learned.flick++;store('ncsaa.exhibition.learned',learned)}
   if(mine&&e.type==='bunt'){learned.bunt++;store('ncsaa.exhibition.learned',learned)}
   if(e.type==='curfew'){msg='Curfew · short fuses';until=wall+1.6}
   if(!classic)continue
   // Baseline messages, kept so before-and-after frames compare like with like.
   if(e.type==='boost'&&mine){msg=e.value===0?'Big Swing · whack to stun':e.value===1?'Energy Drink · faster feet':'Oven Mitt · one blast shield';until=wall+1.15}
   if(e.type==='shield'&&mine){msg='Oven Mitt blocked the blast';until=wall+1.2}
   if(e.type==='ruling'){msg=e.detail+' · '+e.value+' '+(e.value===1?'hit':'hits');until=wall+1.15}
   if(e.type==='swat'&&e.detail==='Big Swing'&&(mine||e.value===0)){msg=e.value===0?'Big Swing got you · seeing stars':'Big Swing · P'+(e.value+1)+' seeing stars';until=wall+.58}
   if(e.type==='dizzy'){msg='Stunned · P'+(e.who+1)+' is seeing stars';until=wall+1.2}
   if(e.type==='flick'&&mine){msg='Charged flick → P'+(e.value+1);until=wall+.6}
   if(e.type==='violation'){msg='HOA #742 · P'+(e.who+1)+' fined $450';until=wall+1.5}
   if(mine&&['hit','crit','bunt'].includes(e.type)){msg=e.type==='crit'?'Perfect! You’re safe.':'Returned! You’re safe.';until=wall+.9}
  }
 }
 function act(id:string){audio.open();if(id==='learn')learn();if(id==='drill')drill();if(id==='play')play();if(id==='help')pause();if(id==='resume'){show(previous);hud();phase='';stocks='';last=0;update()}}
 function equip(next:number){if(!TOOLS.includes(next))return;gear=next;world.players[0].seat.gear=gear;field.equip(0,gear);store('ncsaa.exhibition.tool',gear);for(const b of panel.querySelectorAll<HTMLElement>('[data-tool]'))b.setAttribute('aria-pressed',String(Number(b.dataset.tool)===gear));const s=panel.querySelector('#tool-stats');if(s)s.innerHTML=toolStats()}
 panel.addEventListener('click',e=>{const el=e.target as HTMLElement,tool=el.closest<HTMLElement>('[data-tool]')?.dataset.tool;if(tool!==undefined){audio.open();equip(Number(tool));return}
  const id=el.closest<HTMLElement>('[data-beta]')?.dataset.beta;if(id)act(id)})
 addEventListener('keydown',e=>{if(e.repeat)return;audio.open();if(['KeyH','Escape'].includes(e.code)){e.preventDefault();if(screen==='pause')act('resume');else pause();return}if(playing()){keys.add(e.code);if(!swingKeys.includes(e.code))taps.add(e.code);if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()}})
 addEventListener('keyup',e=>{if(keys.has(e.code)&&swingKeys.includes(e.code))taps.add('swing');keys.delete(e.code)})
 addEventListener('blur',()=>{keys.clear();taps.clear();if(playing())pause()})
 intro()
 function frame(now:number){const dt=Math.min(.10,(now-(last||now))/1000);last=now;wall+=dt
  if(playing()){
   if(hold>0){hold-=dt;taps.clear();if(field.cues)field.cues.preview=hold>0?0:-1;field.render(world,1,dt);update()}
   else{acc+=dt;while(acc>=DT){const c=world.players[0].input;c.x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));c.z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
     c.hold=swingKeys.some(k=>keys.has(k));c.swing=taps.has('swing');c.bunt=taps.has('KeyK')||taps.has('KeyX');c.dash=taps.has('KeyI')||taps.has('KeyV');const free=world.freeze<=0;world.step();if(free)taps.clear();acc-=DT}
    events();hint();const h=field.hints[0];if(h==='flick'||h==='bunt')shown[h]+=dt
    field.render(world,acc/DT,dt);if(world instanceof Lesson&&world.phase==='walk'){const ring=field.rings[0];ring.visible=true;ring.position.set(world.spot.x,.07,world.spot.z);ring.scale.setScalar(1.1);field.renderer.render(field.scene,field.camera)}update()}
  }else{if(screen==='intro')field.render(world,1,dt);if(screen==='intro'||screen==='pause')strip.frame(wall,gear)}
  requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}
