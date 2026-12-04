import { arenas,cliques,gearNames,gearOpen,modes,roster,tools,upgradeCost,upgrades } from './content'
import { COLORS } from './view/cast'
import { face } from './view/portraits'
import { hearts,icon,stat,type IconName } from './ui/icons'
import { activeBoosts } from './sim/pickups'
import { Controls } from './input'
import { Booth } from './broadcast'
import { Sound } from './sound'
import { Music } from './music'
import { ACTIONS,defaultKeys,readSave,shortKey,writeSave,type Action } from './save'
import { TouchPad,touchPlay } from './touch'
import { ToolStrip } from './view/toolstrip'
import { TIERS,Brain } from './sim/bots'
import { createWorld,LaunchDay,YardSale,BattingCage } from './sim/modes'
import { Match } from './sim/match'
import { Lesson } from './sim/lesson'
import { GuidedMatch,ShotLab } from './sim/guided'
import { command,DT,mph,type Arena,type Command,type Mode,type Seat } from './sim/types'
import { Field } from './view/field'
const $=<T extends Element=HTMLElement>(s:string)=>document.querySelector<T>(s)!
const button=(id:string,label:string,kind='')=>`<button data-go="${id}" class="${kind}">${label}</button>`
const btn=(id:string,label:string,kind='secondary')=>`<button data-go="${id}" class="btn ${kind}">${label}</button>`
const opts=(list:string[],v:number)=>list.map((s,i)=>`<option value="${i}" ${i===v?'selected':''}>${s}</option>`).join('')
/** A choice with one value on show and a slab button either side. The select stays, so a click or a key opens the full list. */
const stepper=(id:string,label:string,options:string,off=false)=>`<div class="field"><span class="label">${label}</span><div class="stepper"><button class="btn secondary" data-step="-1" aria-label="Previous ${label}" ${off?'disabled':''}>${icon('back')}</button><select id="${id}" aria-label="${label}" ${off?'disabled':''}>${options}</select><button class="btn secondary" data-step="1" aria-label="Next ${label}" ${off?'disabled':''}>${icon('next')}</button></div></div>`
const toolStats=(gear:number)=>{const t=tools[gear];return stat('Power',t.power/5)+stat('Reach',t.reach/5)+stat('Speed',t.speed/5)}
const modeIcon:Record<string,IconName>={hot:'flame',launch:'launch',yard:'tag',cage:'target'}
const clock=(s:number)=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')
const usd=(n:number)=>'$'+Math.floor(n).toLocaleString('en-US')
const notes:Record<string,string>={hot:'Return the ticking spud. The last hitter is safe.',launch:'Set the loft, find the foil seam and ride the bounce.',yard:'Save five prized possessions. Ruin the neighbors’ resale value.',cage:'Hit moving targets to buy time for the garage.'}
const devices=['auto','keys1','keys2','pad0','pad1','pad2','pad3','cpu'],names=['Keyboard or pad 1','Keyboard 1','Keyboard 2','Gamepad 1','Gamepad 2','Gamepad 3','Gamepad 4','CPU neighbor']
const SEASON=[0,1,2,0,3,4,1,5,3,5]
type Screen='title'|'modes'|'setup'|'season'|'garage'|'settings'|'credits'|'play'|'pause'|'results'
export class Desk{
 save=readSave();sound=new Sound();music=new Music(this.sound);booth=new Booth()
 ui=$('#ui');panel:HTMLElement;labels:HTMLElement;fx:HTMLElement;field:Field;input:Controls
 screen:Screen='title';settingsFrom:Screen='title';mode:Mode='hot';arena=arenas[0];tier=2;team=false;inSeason=false;bindingSet=0
 seats:Seat[]=[0,3,6,9].map((char,i)=>({char,gear:0,bot:i>0,tier:2}));devices=['auto','cpu','cpu','cpu']
 editSeat=0;world:ReturnType<typeof createWorld>;seed=1996;serial=0;acc=0;last=0;wall=0;nextHUD=0;lastFlash=0;call='';callTo=0;callType='';saved=true;paused=true;resultSaved=false;lastUnlock=0;pendingPaint=false;attractWorld:Match;autoplay=false
 touch=touchPlay();pad?:TouchPad;strip=new ToolStrip(gearNames.map((_,i)=>i))
 hudEls:Record<string,HTMLElement>={};splitSeats:number[]=[];onScreenChange:(()=>void)|null=null;chipKey='';hurt=new Set<number>()
 constructor(){
  this.ui.innerHTML='<div id="world-labels" class="markers"></div><div id="impact" aria-hidden="true"></div><div id="desk"></div>'
  if(this.touch){this.pad=new TouchPad(this.ui);document.body.classList.add('touch')}this.panel=$('#desk');this.labels=$('#world-labels');this.fx=$('#impact');this.field=new Field($('#field'),this.labels)
  this.input=new Controls(this.save,$('#field'));this.input.onGesture=()=>this.sound.open();this.input.onPause=()=>this.pause();this.input.onBack=()=>this.back();this.input.onPadLost=()=>this.pause()
  this.attractWorld=new Match({arena:arenas[0],seats:this.seats.map(s=>({...s,bot:true})),seed:1996});this.world=this.attractWorld
  this.panel.addEventListener('click',e=>{const step=(e.target as Element).closest<HTMLElement>('[data-step]');if(step){this.sound.open();this.step(step);return}
   const el=(e.target as Element).closest<HTMLElement>('[data-go]');if(!el)return;this.sound.open();this.action(el.dataset.go!)})
  this.panel.addEventListener('change',e=>this.changed(e.target as HTMLSelectElement))
  this.panel.addEventListener('input',e=>{const el=e.target as HTMLInputElement;if(el.type!=='range')return;const k=el.dataset.volume as 'master'|'music'|'sfx'|'shake';if(k){this.save[k]=Number(el.value)/100;el.nextElementSibling!.textContent=el.value+'%';this.configure();this.store()}})
  this.configure();this.title();requestAnimationFrame(t=>this.frame(t))
 }
 store(){this.saved=writeSave(this.save)}
 configure(){const s=this.save,a=this.sound;a.volume=s.master;a.musicLevel=s.music;a.effectsLevel=s.sfx;a.speech=s.tts;a.mix();this.field.shakeLevel=s.shake;this.field.split=s.split}
 bar(){return '<header class="network"><div class="hud-brand"><b>06</b><span>Channel Six Sports</span></div></header>'}
 layout(title:string,body:string,back=true,lead=''){return `<div class="menubg"></div><div class="menuwrap"><section class="card panel"><div class="cardhead">${back?`<button data-go="back" class="btn round secondary" aria-label="Back">${icon('back')}</button>`:lead}<h1>${title}</h1></div>${body}</section></div>`}
 /** Draws a screen. A redraw of the screen already showing keeps its scroll position and focus, and does not replay the entrance. */
 set(screen:Screen,html:string,focus=true){
  const same=this.screen===screen&&this.panel.childElementCount>0,was=same?document.activeElement as HTMLElement|null:null,key=was?.dataset?.go?`[data-go="${was.dataset.go}"]`:was?.id?'#'+was.id:''
  const at=same?['.menuwrap','.card'].map(s=>this.panel.querySelector(s)?.scrollTop??0):[0,0]
  this.screen=screen;this.input.focusGame=screen==='play';this.input.clear();this.panel.className='screen-'+screen+(same?'':' fresh');this.panel.innerHTML=html;this.pad?.show(screen==='play');this.panel.querySelector('.toolslot')?.append(this.strip.canvas)
  if(same)['.menuwrap','.card'].forEach((s,i)=>{const el=this.panel.querySelector(s);if(el)el.scrollTop=at[i]})
  if(focus)((key?this.panel.querySelector<HTMLElement>(key):null)??this.panel.querySelector<HTMLElement>('.primary,.eventrow')??this.panel.querySelector<HTMLElement>('button:not(:disabled),select'))?.focus({preventScroll:true});this.onScreenChange?.()}
 /** A stepper button moves its select to the next choice that is open, wrapping at either end. */
 step(el:HTMLElement){const sel=el.parentElement!.querySelector('select')!,o=[...sel.options],n=o.length,dir=Number(el.dataset.step);if(sel.disabled||n<2)return;let i=sel.selectedIndex;do{i=(i+dir+n)%n}while(o[i].disabled&&i!==sel.selectedIndex)
  if(i===sel.selectedIndex)return;sel.selectedIndex=i;this.changed(sel);if(!el.isConnected)this.panel.querySelector<HTMLElement>(`#${sel.id}`)?.parentElement?.querySelector<HTMLElement>(`[data-step="${dir}"]`)?.focus({preventScroll:true})}
 title(){
  this.inSeason=false;this.sound.track='menu';this.field.load(this.attractWorld,true)
  this.set('title',`<div class="titlewash"></div>${this.bar()}<section class="titlecopy"><h1 class="logo">CUL-DE-<em>SMACK</em></h1><p>Competitive backyard batting.</p><div class="titlebuttons">${btn('modes',icon('play')+'Play','primary big')}${btn('season',icon('trophy')+'HOA Season','secondary big')}</div><nav>${btn('learn',icon('book')+'First return','secondary small')}${btn('garage',icon('upgrade')+'Garage','secondary small')}${btn('settings',icon('gear')+'Settings','secondary small')}${btn('credits',icon('info')+'Credits','secondary small')}</nav></section>`)
 }
 modes(){this.inSeason=false;const list=(['hot','launch','yard','cage'] as Mode[]).map(m=>`<button class="eventrow" data-go="mode-${m}"><span class="eventno">${icon(modeIcon[m])}</span><span><strong>${modes[m]}</strong><small>${notes[m]}</small></span><b>${m==='hot'||m==='yard'?icon('users')+'1–4':icon('user')+'Solo'}</b></button>`).join('');this.set('modes',this.layout('Pick an event',list))}
 setup(){
  const solo=this.mode==='launch'||this.mode==='cage',count=solo?1:4;if(this.editSeat>=count)this.editSeat=0
  const i=this.editSeat,p=this.seats[i],r=roster[p.char],locked=(n:number)=>!gearOpen(n,this.save.unlocks)
  const gearOpts=tools.map((g,n)=>`<option value="${n}" ${n===p.gear?'selected':''} ${locked(n)?'disabled':''}>${g.name}</option>`).join('')
  const all=arenas.filter(a=>a.mode===this.mode)
  const seats=Array.from({length:count},(_,k)=>`<button data-go="seat-${k}" class="seat${k===i?' chosen':''}" style="--c:${COLORS[k]}">${face(this.seats[k].char)}<span>P${k+1} ${roster[this.seats[k].char].first}</span><small>${this.devices[k]==='cpu'?'CPU':'PLAYER'}</small></button>`).join('')
  const pads=devices.map((d,j)=>`<option value="${d}" ${this.devices[i]===d?'selected':''} ${(d==='auto'&&i!==0)||(solo&&d==='cpu')?'disabled':''}>${names[j]}</option>`).join('')
  this.set('setup',this.layout(this.inSeason?'Season lineup':modes[this.mode],`<div class="setupgrid"><div>${stepper('venue','Venue',opts(all.map(a=>a.name),all.indexOf(this.arena)),this.inSeason)}
   ${!solo?stepper('tier','CPU difficulty',opts(TIERS,this.tier)):''}
   ${this.mode==='hot'&&!this.inSeason?stepper('format','Format',opts(['Free-for-all','Teams · P1 + P3 vs P2 + P4'],+this.team)):''}
   <div class="seatstrip" style="grid-template-columns:repeat(${count},1fr)">${seats}</div>${stepper('device',`P${i+1} controller`,pads)}</div>
   <div class="lineup"><div class="who" style="--c:${COLORS[i]}">${face(p.char)}<div><span class="badge">${cliques[Math.floor(p.char/3)]}</span><h2>${r.first}</h2><p>${r.bio}</p></div></div>
   ${stepper('character','Neighbor',opts(roster.map(v=>v.name),p.char))}<div class="statblock">${stat('Run',r.stats[0]/10)}${stat('Power',r.stats[1]/10)}${stat('Curve',r.stats[2]/10)}</div>
   ${stepper('gear','Tool',gearOpts)}<div class="toolstrip gearstrip" role="group" aria-label="Tool preview"><div class="toolslot"></div><div class="toolbtns">${tools.map((g,n)=>`<button data-go="gear-${n}" title="${g.name}" aria-label="${g.name}" aria-pressed="${n===p.gear}" ${locked(n)?'disabled':''}>${locked(n)?icon('lock'):''}</button>`).join('')}</div></div><div class="statblock" id="gear-stats">${toolStats(p.gear)}</div></div></div>
   <div class="cardfoot">${btn('start',icon('play')+(this.mode==='launch'?'Take the tee':'Start'),'primary big')}</div>`))
 }
 season(){
  const n=this.save.season,done=n>=10;this.inSeason=true
  const tiles=SEASON.map((a,i)=>`<li class="${i<n?'cleared':i===n?'active':''}"><b>${i+1}</b><span>${i===4?'Rival cul-de-sac':i===8?'Playoff semifinal':i===9?'Block Party Final':arenas[a].name}</span><em>${i<n?icon('check'):i===n?'<span class="badge">Up next</span>':''}</em></li>`).join('')
  this.set('season',this.layout('HOA Season',`${done?'<p class="trophy">'+icon('trophy')+' The golden lawn flamingo is yours.</p>':''}<ol class="circuit">${tiles}</ol><div class="cardfoot"><small class="badge">${icon('trophy')}${this.save.flags} won</small>${btn(done?'season-new':'fixture',icon('play')+(done?'New season':'Play block '+(n+1)),'primary big')}</div>`))
 }
 garage(){
  const rows=upgrades.map((u,i)=>{const lv=this.save.upgrades[i],cost=upgradeCost[i]*(lv+1);return `<div class="shoprow"><div><strong>${u}<span class="pips" aria-label="Level ${lv} of 4">${[0,1,2,3].map(k=>`<i class="${k<lv?'on':''}"></i>`).join('')}</span></strong><small>${['Extra turf bounce','Longer flight clock','Faster tee release','More lift while gliding'][i]}</small></div><button data-go="buy-${i}" class="btn small ${lv>=4?'secondary':'primary'}" ${lv>=4||this.save.wallet<cost?'disabled':''}>${lv>=4?icon('check')+'Maxed':usd(cost)}</button></div>`}).join('')
  this.set('garage',this.layout('Garage',`<div class="account"><span>FINE BOUNTY</span><strong>${usd(this.save.wallet)}</strong></div>${rows}<div class="cardfoot"><small>Earn bounty in Launch Day.</small>${btn('mode-launch',icon('launch')+'Launch Day','primary')}</div>`))
 }
 settings(from?:Screen){
  if(from)this.settingsFrom=from
  const s=this.save,sliders=(['master','music','sfx','shake'] as const).map((k,i)=>`<label class="slider"><span>${['Master','Music','Effects','Camera shake'][i]}</span><input type="range" min="0" max="100" data-volume="${k}" value="${Math.round(s[k]*100)}"><output>${Math.round(s[k]*100)}%</output></label>`).join('')
  const pick=this.bindingSet,m=pick<2?s.keys[pick]:s.pads[pick-2],toggle=(k:string,label:string,on:boolean,text=on?'On':'Off')=>button('toggle-'+k,`${label}<b class="${on?'on':''}">${text}</b>`,'option')
  this.set('settings',this.layout('Settings',`<div class="settinggrid"><div>${sliders}<div class="toggles">${toggle('subs','Commentary subtitles',s.subs)}${toggle('tts','Spoken commentary',s.tts)}${toggle('guided','Solo return assist',s.guided)}${toggle('split','Multiplayer camera',s.split,s.split?'Split':'Shared')}</div></div>
  <div class="rebind">${stepper('bindset','Controls',opts(['Keyboard 1','Keyboard 2','Gamepad 1','Gamepad 2','Gamepad 3','Gamepad 4'],pick))}<div class="bindlist">${ACTIONS.map(a=>button('bind-'+a,`${a.replace(/([A-Z])/g,' $1')}<kbd>${shortKey(m[a])}</kbd>`,'bind')).join('')}</div><p class="statusnote" id="binding-note" aria-live="polite">Pick an action, then press its new key.</p></div></div>`))
 }
 credits(){this.set('credits',this.layout('Credits','<div class="credits"><b>National Cul-de-Sac Athletic Association</b><p>Season coverage by Channel Six Sports. Skip calls the play. Barbara keeps the receipts.</p><p>The first sanctioned swing crossed the Hendersons’ pool in 1996. The county seismograph kept score.</p><hr><p>Game, original toy models, procedural sound and broadcast design by Codex for Ben Tan. Built with Three.js and cannon-es. Barlow Condensed is distributed under the SIL Open Font License.</p></div>'))}
 action(id:string){
  if(this.input.caps)return
  if(id==='back'){this.back();return}
  if(id==='shotlab'){this.mode='hot';this.arena=arenas[0];this.inSeason=false;this.world=new ShotLab({arena:this.arena,seats:[{...this.seats[0],bot:false},{...this.seats[1],bot:true}],seed:1996});this.field.load(this.world);this.booth=new Booth();this.serial=0;this.acc=0;this.paused=false;this.call='';this.callTo=0;this.input.twoKeys=false;this.hud();return}
  if(id==='learn'){this.mode='hot';this.arena=arenas[0];this.inSeason=false;this.world=new Lesson();this.field.load(this.world);this.booth=new Booth();this.serial=0;this.acc=0;this.paused=false;this.call='';this.callTo=0;this.input.twoKeys=false;this.hud();return}
  if(id==='from-lesson'){this.save.learned=true;this.store();this.start();return}
  if(id==='modes'){this.modes();return}if(id==='season'){this.season();return}if(id==='garage'){this.garage();return}if(id==='credits'){this.credits();return}
  if(id==='settings'){this.settings(this.screen);return}if(id==='title'){this.title();return}
  if(id.startsWith('mode-')){this.inSeason=false;this.mode=id.slice(5) as Mode;this.arena=arenas.find(a=>a.mode===this.mode)!;this.editSeat=0;if((this.mode==='launch'||this.mode==='cage')&&this.devices[0]==='cpu')this.devices[0]='auto';this.setup();return}
  if(id.startsWith('gear-')){const n=Number(id.slice(5));if(gearOpen(n,this.save.unlocks)){this.seats[this.editSeat].gear=n;this.syncGear()}return}
  if(id.startsWith('seat-')){this.editSeat=Number(id.slice(5));this.setup();return}
  if(id==='fixture'){this.mode='hot';this.team=false;this.inSeason=true;this.arena=arenas[SEASON[this.save.season]];this.editSeat=0;this.setup();return}
  if(id==='season-new'){this.save.season=0;this.store();this.season();return}
  if(id==='start'&&this.mode==='hot'&&!this.save.learned&&this.devices[0]!=='cpu'){this.world=new Lesson();this.field.load(this.world);this.booth=new Booth();this.serial=0;this.acc=0;this.paused=false;this.call='';this.callTo=0;this.input.twoKeys=false;this.hud();return}
  if(id==='start'||id==='rematch'){this.start();return}if(id==='resume'||id==='pause'){this.pause();return}
  if(id.startsWith('buy-')){const n=Number(id.slice(4)),cost=upgradeCost[n]*(this.save.upgrades[n]+1);if(this.save.upgrades[n]<4&&this.save.wallet>=cost){this.save.wallet-=cost;this.save.upgrades[n]++;this.store()}this.garage();return}
  if(id.startsWith('toggle-')){const k=id.slice(7) as 'subs'|'tts'|'split'|'guided';this.save[k]=!this.save[k];this.configure();this.store();this.settings();return}
  if(id.startsWith('bind-')){const pick=this.bindingSet,action=id.slice(5) as Action;this.input.caps={device:pick<2?'keys':'pads',seat:pick<2?pick:pick-2,action,armed:false,callback:()=>{this.store();this.settings()}};$('#binding-note').textContent=pick<2?'Press the new key for '+action+'.':'Release the controls, then press a button or move a stick for '+action+'.';return}
 }
 changed(el:HTMLSelectElement){
  const p=this.seats[this.editSeat]
  if(el.id==='venue')this.arena=arenas.filter(v=>v.mode===this.mode)[Number(el.value)]
  if(el.id==='tier')this.tier=Number(el.value)
  if(el.id==='format')this.team=el.value==='1'
  if(el.id==='character'){p.char=Number(el.value);this.setup()}
  if(el.id==='gear'){p.gear=Number(el.value);this.syncGear()}
  if(el.id==='device'){const next=el.value;const old=this.devices[this.editSeat];if(next!=='cpu'){const j=this.devices.indexOf(next);if(j>=0&&j!==this.editSeat)this.devices[j]=old==='auto'?'cpu':old}this.devices[this.editSeat]=next;this.setup()}
  if(el.id==='bindset'){this.bindingSet=Number(el.value);this.settings()}
 }
 syncGear(){const gear=this.seats[this.editSeat].gear,sel=this.panel.querySelector<HTMLSelectElement>('#gear');if(sel)sel.value=String(gear);this.panel.querySelectorAll<HTMLElement>('.gearstrip button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===gear)));const s=this.panel.querySelector('#gear-stats');if(s)s.innerHTML=toolStats(gear)}
 /** The labels a player's tag prints for swing and bunt, from the device and bindings that player is using. */
 keyLabels(id:number){const dev=this.world instanceof Lesson||this.world instanceof ShotLab?'auto':this.devices[id];if(this.touch||dev.startsWith('pad'))return {swing:'',bunt:''};const k=this.save.keys[dev==='keys2'?1:0],alias=dev!=='keys2'&&!this.input.twoKeys;return {swing:alias&&k.swing===defaultKeys[0].swing?'Z':shortKey(k.swing),bunt:alias&&k.bunt===defaultKeys[0].bunt?'X':shortKey(k.bunt)}}
 back(){if(this.input.caps){this.input.caps=null;this.settings();return}
  if(this.screen==='play'||this.screen==='pause'){this.pause();return}
  if(this.screen==='setup'){this.inSeason?this.season():this.modes();return}
  if(this.screen==='settings'&&this.settingsFrom==='pause'){this.pauseMenu();return}
  if(this.screen!=='title')this.title()
 }
 start(){
  const solo=this.mode==='cage'||this.mode==='launch',seats=this.seats.slice(0,solo?1:4).map((p,i)=>({...p,bot:this.devices[i]==='cpu',tier:this.tier}))
  this.world=createWorld({arena:this.arena,seats,teams:this.mode==='hot'&&this.team,guided:!this.inSeason&&this.mode==='hot'&&this.save.guided&&seats.filter(p=>!p.bot).length===1,seed:++this.seed,upgrades:[...this.save.upgrades]});this.field.load(this.world);this.field.split=this.save.split
  this.booth=new Booth();this.serial=0;this.acc=0;this.paused=false;this.resultSaved=false;this.autoplay=false;this.input.twoKeys=this.devices.includes('keys2')&&!solo;this.call='';this.callTo=0;this.fx.className=''
  this.hud();this.input.focusGame=true;this.nextHUD=0;this.sound.track=this.mode
 }
 pauseMenu(){this.paused=true;this.set('pause',this.layout('Time out',`<div class="pauselist">${btn('resume',icon('play')+'Resume','primary big')}${btn('settings',icon('gear')+'Settings')}${btn('rematch',icon('restart')+'Restart')}${btn('learn','Practice return')}${btn('shotlab','Practice shots')}${btn('title','Return to title','quiet')}</div>`,false))}
 pause(){if(this.screen==='play'){this.pauseMenu();return}if(this.screen==='pause'){this.paused=false;this.acc=0;this.hud()}}
 hud(){this.chipKey='';this.hurt.clear();this.set('play',`<div class="hud-brand"><b>06</b><span>${(this.inSeason?'Block '+(this.save.season+1)+' · ':'')+this.arena.name}</span><em id="timer"></em></div><div class="chips" id="cards"></div><div id="payload" class="hud-pill" hidden><span>${icon('timer')}<b id="fuse"></b></span><span>${icon('speed')}<b id="mph"></b><small>MPH</small></span></div><button class="btn round secondary pauser" data-go="pause" aria-label="Pause game">${icon('pause')}</button><div id="modehud"></div><div id="boostline"></div><div id="callout"></div><div id="stamp"></div><div id="split-labels"></div><footer class="ticker"><b id="speaker">SKIP</b><span id="tickertext">First serve from the local association.</span></footer>`,false)
  this.hudEls={};for(const k of ['timer','cards','payload','fuse','mph','modehud','boostline','callout','stamp','speaker','tickertext','split-labels'])this.hudEls[k]=$('#'+k)
  const s=this.world.players.filter(p=>!p.seat.bot);this.hudEls['split-labels'].innerHTML=this.save.split&&s.length>1?s.map((p,i)=>`<small style="left:${i%2*50+1}%;top:${i?`${s.length>2?Math.floor(i/2)*50+12:14}%`:'max(13%,106px)'}">P${p.id+1} / ${roster[p.seat.char].first}</small>`).join(''):''
  this.field.keys=this.world.players.map(p=>p.seat.bot?{swing:'',bunt:''}:this.keyLabels(p.id))
  this.paintHUD()
 }
 paintHUD(){
  if(this.screen!=='play')return;const h=this.hudEls,w=this.world,b=w.balls.find(v=>v.active),p=w.players[0],cur=w instanceof Match&&w.curfew
  h.timer.textContent=w instanceof LaunchDay?(w.airborne?Math.max(0,w.balls[0].fuse).toFixed(1)+'s':'TEE'):cur?'CURFEW':clock(w instanceof BattingCage?w.timer:(w as Match).timer)
  // Chips are redrawn only when a heart changes. The chip that just lost one flashes.
  if(w instanceof Match){const yard=w instanceof YardSale,key=w.players.map(v=>v.lives+(v.alive?'a':'x')).join()+[...this.hurt].join()
   if(key!==this.chipKey){this.chipKey=key;h.cards.innerHTML=w.players.map((v,i)=>`<span class="pchip${this.hurt.has(i)?' hit':''}${v.alive?'':' out'}" style="--c:${COLORS[i]}">${face(v.seat.char)}<b>P${i+1}</b>${!v.alive?'<small>OUT</small>':yard?`<small>${icon('tag')} ${v.lives}</small>`:hearts(v.lives)}</span>`).join('');this.hurt.clear()}}
  h.boostline.textContent=w instanceof Match?w.players.filter(v=>!v.seat.bot).map(v=>{const boosts=activeBoosts(v);return boosts?'P'+(v.id+1)+' · '+boosts:''}).filter(Boolean).join('   /   '):''
  let teach='',live=false
  if(w instanceof ShotLab){const p=w.players[0],sig='lab'+(w.players[1]?.dizzy>0?2:p.flickReady?1:0)+w.lastShot;if(h.modehud.dataset.stage!==sig){h.modehud.dataset.stage=sig;h.modehud.innerHTML='<div class="meter"><small>SHOT PRACTICE</small><strong>'+(w.players[1]?.dizzy>0?'Rival stunned':p.flickReady?'Flick ready':w.lastShot==='bunt'?'Tap it short':'Drive it forward')+'</strong><span>'+(this.touch?'SWING drives · BUNT taps':'Z/J drive · X/K tap')+'<br>Hold swing for ¼ second to charge a flick.</span></div>'}}
  else if(w instanceof Lesson){const stage=w.phase;if(h.modehud.dataset.stage!==stage){h.modehud.dataset.stage=stage;h.modehud.innerHTML=stage==='done'?'<div class="meter"><small>RULING / P2 LOSES A HEART</small><strong>That’s Hot Potato.</strong>'+btn('from-lesson',icon('play')+'Play the match','primary')+btn('shotlab','Practice shots','secondary small')+'</div>':'<div class="meter"><small>FIRST RETURN / P1 IN ORANGE</small><strong>'+({walk:'Move to the gold ring',receive:'Tap swing to return',safe:'You hit last. You’re safe.',done:''}[stage])+'</strong><span>'+((this.touch?{walk:'Drag the left stick.',receive:'Tap SWING.',safe:'Watch the other neighbor’s hearts.',done:''}:{walk:'Press → or D, or move your left stick.',receive:'Z, J, Space or the bottom face button.',safe:'Watch the other neighbor’s hearts.',done:''})[stage])+'</span>'+btn('from-lesson','Skip to match','secondary small')+'</div>'}}
  else if(w instanceof LaunchDay){
   if(!w.airborne){const lab=['LOFT ANGLE','SWING POWER','FOIL SWEET-SPOT'][w.beat];h.modehud.innerHTML=`<div class="meter"><small>TEE BOX &nbsp; ${w.beat+1}/3 &nbsp; · &nbsp; WIND ${w.wind>0?'→':'←'}</small><strong>${lab}</strong><div class="meterbar"><i style="left:${w.meter*100}%"></i></div><span>Release swing to lock</span></div>`}
   else{h.modehud.innerHTML=`<div class="distance"><b>${w.yards.toLocaleString()} <small>YD</small></b><span>${usd(w.damage)} DAMAGE &nbsp; · &nbsp; ${w.boosts} GRILL BOOSTS</span></div>`;teach=w.airAge<5?'HOLD TO GLIDE':''}
  }else if(w instanceof BattingCage){h.modehud.innerHTML=`<div class="distance"><b>${w.score.toLocaleString()} <small>PTS</small></b><span>COMBO ×${w.combo} &nbsp; · &nbsp; GARAGE ${w.garage}/3</span></div>`;teach=w.elapsed<6?'RETURN THE PITCH':''}
  else{live=!!b;if(h.modehud.innerHTML)h.modehud.innerHTML='';teach=w.elapsed<5&&w instanceof YardSale?'PROTECT FIVE ASSETS':''}
  h.payload.hidden=!live;if(live&&b){h.fuse.textContent=Math.max(0,b.fuse).toFixed(1)+'s';h.mph.textContent=String(mph(b.speed))}
  // Returns, charge and seats are called on the player's own tag, in that player's viewport.
  if(!(w instanceof Match)&&p.flickReady)teach='FLICK READY';h.callout.textContent=this.wall<this.callTo?this.call:teach;h.callout.className=this.wall<this.callTo?this.callType:'teach'
  const tick=h.speaker.parentElement!;tick.hidden=!this.save.subs;h.speaker.textContent=this.booth.who;h.tickertext.textContent=this.booth.line
 }
 advance(override?:Command[]){
  const w=this.world;if(w.finished)return;const free=w.freeze<=0
  for(const p of w.players)if(!p.seat.bot){if(override?.[p.id])Object.assign(p.input,override[p.id]);else{let dev=w instanceof Lesson?'auto':this.devices[p.id];if(dev==='auto'&&this.devices.slice(1,w.players.length).includes('pad0'))dev='keys1';this.input.sample(p.id,dev,p.input)}}
  w.step();if(free)this.input.consumed()
 }
 events(){
  const w=this.world;if(w.serial-this.serial>95)this.serial=w.serial-95
  while(this.serial<w.serial){const e=w.event(++this.serial),p=w.players[e.who];this.sound.event(e,p?.seat.gear??0)
   if(this.booth.react(e,this.wall,p?.seat.char??0))this.sound.say(this.booth.line,this.booth.who==='BARBARA')
   if(['bunt','chain','target','pickup','curfew','eliminated'].includes(e.type)){this.call=e.type==='target'?'TARGET CLEARED':e.type==='chain'?'GRILL CHAIN':e.type==='bunt'?'DROP-STOP BUNT':e.type==='curfew'?'NOISE-ORDINANCE CURFEW':e.type==='eliminated'?'PROPERTY-VALUE DEVALUATION':e.detail;this.callTo=this.wall+.9;this.callType='shout'}
   if(e.type==='violation')this.hurt.add(e.who)
   if(e.type==='violation'&&this.screen==='play'){const stamp=this.hudEls.stamp;stamp.innerHTML=`<b>HOA VIOLATION #742</b><span>UNAPPROVED THERMAL DETONATION</span><strong>P${e.who+1} &nbsp; · &nbsp; $450 FINE</strong>`;stamp.animate([{opacity:0,transform:'scale(1.38) rotate(-8deg)'},{opacity:1,offset:.1,transform:'scale(1) rotate(-8deg)'},{opacity:1,offset:.75},{opacity:0}],{duration:1350})}
   if(e.type==='crit'||e.type==='blast'||e.type==='hit'&&e.value>100){const streak=e.type!=='blast';this.fx.className=streak?'speedlines':'blastwash';this.fx.animate([{opacity:streak?.38:.45},{opacity:0}],{duration:Math.max(95,w.stopLength*1100)})}
  }
 }
 results(){
  const w=this.world,win=w.winner,p=w.players[win]??w.players[0],victory=win===0||(w.options.teams&&win%2===0);const prior=this.save.unlocks
  if(!this.resultSaved){this.resultSaved=true;this.save.rounds++;if(victory)this.save.wins++
   if(w instanceof LaunchDay){this.save.wallet+=w.bounty;this.save.bestYards=Math.max(this.save.bestYards,w.yards)}
   if(w instanceof BattingCage)this.save.bestCombo=Math.max(this.save.bestCombo,w.best)
   this.save.unlocks=Math.max(prior,Math.min(5,1+this.save.rounds));if(this.save.unlocks>=5&&(this.save.bestCombo>=10||this.save.bestYards>=1500||w instanceof Match&&w.topRally>=14))this.save.unlocks=6
   if(this.inSeason&&(this.save.season<9||victory)){this.save.season++;if(this.save.season===10)this.save.flags++}
   this.store();this.lastUnlock=this.save.unlocks>prior?this.save.unlocks:0}
  const best=(f:(q:typeof p)=>number)=>w.players.reduce((a,b)=>f(b)>f(a)?b:a,p),title=w instanceof LaunchDay?w.yards.toLocaleString()+' yards':w instanceof BattingCage?w.score.toLocaleString()+' points':w.options.teams?'Team '+(win%2?'2 / 4':'1 / 3')+' wins':roster[p.seat.char].first+' wins'
  const lines:[string,string|number,IconName][]=w instanceof LaunchDay?[['Property damage',usd(w.damage),'flame'],['Distance × damage',w.score.toLocaleString(),'target'],['Grill boosts',w.boosts,'bolt'],['Fine bounty','+'+usd(w.bounty),'tag']]:w instanceof BattingCage?[['Longest combo','×'+w.best,'bolt'],['Targets hit',w.landed,'target'],['Time earned','+'+w.bonus+' sec','timer'],['Garage panels',w.garage+'/3','home']]:[['Cul-de-Sac MVP',roster[p.seat.char].first,'trophy'],['Most HOA violations',roster[best(q=>q.stat.violations).seat.char].first,'flag'],['Biggest crater',roster[best(q=>q.stat.biggest).seat.char].first,'flame'],['Sweet-spot menace',roster[best(q=>q.stat.crits).seat.char].first,'star']]
  const champ=w instanceof Match&&!w.options.teams?`<span class="champ" style="--c:${COLORS[p.id]}">${face(p.seat.char)}</span>`:''
  this.paused=true;this.set('results',this.layout(title,`<div class="receipt">${lines.map(([k,v,ic])=>`<div>${icon(ic)}<span>${k}</span><strong>${v}</strong></div>`).join('')}</div>${this.lastUnlock?`<p class="trophy">${icon('star')} New tool · ${gearNames[this.lastUnlock-1]}</p>`:''}${this.inSeason&&this.save.season===10?`<p class="trophy">${icon('trophy')} Golden lawn flamingo</p>`:''}${!this.saved?'<p class="statusnote">Browser storage is unavailable. This result is held for this session.</p>':''}<div class="resultbuttons">${this.inSeason?btn('season',icon('trophy')+'Season hub','primary big'):btn('rematch',icon('restart')+'Rematch','primary big')}${w instanceof LaunchDay?btn('garage',icon('upgrade')+'Garage'):''}${btn('modes','Change event')}${btn('title',icon('home')+'Title','quiet')}</div>`,false,champ))
 }
 frame(now:number){const dt=Math.min(.10,(now-(this.last||now))/1000);this.last=now;this.wall+=dt;this.input.poll(this.wall)
  if(this.screen==='play'&&!this.paused){this.acc+=dt;while(this.acc>=DT){this.advance();this.acc-=DT}this.events();this.field.render(this.world,this.acc/DT,dt);if(this.wall>=this.nextHUD){this.nextHUD=this.wall+.065;this.paintHUD()}if(this.world.finished)this.results()}
  else if(this.screen==='title'||this.field.attract){this.field.render(this.attractWorld,1,dt)}
  if(this.screen==='setup')this.strip.frame(this.wall,this.seats[this.editSeat].gear)
  this.music.play(this.screen==='play'?(this.world instanceof Match&&this.world.curfew?'curfew':this.mode):'menu');requestAnimationFrame(t=>this.frame(t))
 }
}

