import { arenas,cliques,gearNames,gearOpen,modes,roster,specials,upgradeCost,upgrades } from './content'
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
const opts=(list:string[],v:number)=>list.map((s,i)=>`<option value="${i}" ${i===v?'selected':''}>${s}</option>`).join('')
const clock=(s:number)=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')
const usd=(n:number)=>'$'+Math.floor(n).toLocaleString('en-US')
const notes:Record<string,string>={hot:'Return the ticking spud. The last hitter is safe.',launch:'Set the loft, find the foil seam and ride the bounce.',yard:'Save five prized possessions. Ruin the neighbors’ resale value.',cage:'Hit moving targets to buy time for the garage.'}
const devices=['auto','keys1','keys2','pad0','pad1','pad2','pad3','cpu'],names=['P1 keyboard / pad 1','Keyboard 1','Keyboard 2','Gamepad 1','Gamepad 2','Gamepad 3','Gamepad 4','CPU neighbor']
const SEASON=[0,1,2,0,3,4,1,5,3,5]
type Screen='title'|'modes'|'setup'|'season'|'garage'|'settings'|'credits'|'play'|'pause'|'results'
export class Desk{
 save=readSave();sound=new Sound();music=new Music(this.sound);booth=new Booth()
 ui=$('#ui');panel:HTMLElement;labels:HTMLElement;fx:HTMLElement;field:Field;input:Controls
 screen:Screen='title';settingsFrom:Screen='title';mode:Mode='hot';arena=arenas[0];tier=2;team=false;inSeason=false;bindingSet=0
 seats:Seat[]=[0,3,6,9].map((char,i)=>({char,gear:0,bot:i>0,tier:2}));devices=['auto','cpu','cpu','cpu']
 editSeat=0;world:ReturnType<typeof createWorld>;seed=1996;serial=0;acc=0;last=0;wall=0;nextHUD=0;lastFlash=0;call='';callTo=0;callType='';saved=true;paused=true;resultSaved=false;lastUnlock=0;pendingPaint=false;attractWorld:Match;autoplay=false
 touch=touchPlay();pad?:TouchPad;strip=new ToolStrip(gearNames.map((_,i)=>i))
 hudEls:Record<string,HTMLElement>={};splitSeats:number[]=[];onScreenChange:(()=>void)|null=null
 constructor(){
  this.ui.innerHTML='<div id="world-labels" class="markers"></div><div id="impact" aria-hidden="true"></div><div id="desk"></div>'
  if(this.touch){this.pad=new TouchPad(this.ui,true);document.body.classList.add('touch')}this.panel=$('#desk');this.labels=$('#world-labels');this.fx=$('#impact');this.field=new Field($('#field'),this.labels)
  this.input=new Controls(this.save,$('#field'));this.input.onGesture=()=>this.sound.open();this.input.onPause=()=>this.pause();this.input.onBack=()=>this.back();this.input.onPadLost=()=>this.pause()
  this.attractWorld=new Match({arena:arenas[0],seats:this.seats.map(s=>({...s,bot:true})),seed:1996});this.world=this.attractWorld
  this.panel.addEventListener('click',e=>{const el=(e.target as Element).closest<HTMLElement>('[data-go]');if(!el)return;this.sound.open();this.action(el.dataset.go!)})
  this.panel.addEventListener('change',e=>this.changed(e.target as HTMLSelectElement))
  this.panel.addEventListener('input',e=>{const el=e.target as HTMLInputElement;if(el.type!=='range')return;const k=el.dataset.volume as 'master'|'music'|'sfx'|'shake';if(k){this.save[k]=Number(el.value)/100;el.nextElementSibling!.textContent=el.value+'%';this.configure();this.store()}})
  this.configure();this.title();requestAnimationFrame(t=>this.frame(t))
 }
 store(){this.saved=writeSave(this.save)}
 configure(){const s=this.save,a=this.sound;a.volume=s.master;a.musicLevel=s.music;a.effectsLevel=s.sfx;a.speech=s.tts;a.mix();this.field.shakeLevel=s.shake;this.field.split=s.split}
 bar(right:string){return `<header class="network"><div class="ident"><strong>06</strong><span>CHANNEL SIX<br><b>SPORTS NETWORK</b></span></div><div class="network-right"><i></i>${right}</div></header>`}
 layout(title:string,body:string,tag='NCSAA / BROADCAST DESK',back=true){return `<div class="menubg"></div>${this.bar(tag)}<div class="menuwrap"><section class="card"><div class="cardhead"><h1>${title}</h1>${back?button('back','‹ Back','subtle'):''}</div>${body}</section></div>`}
 set(screen:Screen,html:string,focus=true){this.screen=screen;this.input.focusGame=screen==='play';this.input.clear();this.panel.className='screen-'+screen;this.panel.innerHTML=html;this.pad?.show(screen==='play');this.panel.querySelector('.toolslot')?.append(this.strip.canvas)
  if(focus)(this.panel.querySelector<HTMLElement>('.primary,.eventrow')??this.panel.querySelector<HTMLElement>('button:not(:disabled),select'))?.focus({preventScroll:true});this.onScreenChange?.()}
 title(){
  this.inSeason=false;this.sound.track='menu';this.field.load(this.attractWorld,true)
  this.set('title',`<div class="titlewash"></div>${this.bar('MAPLE COURT  /  SATURDAY BROADCAST')}<section class="titlecopy"><div class="program"><i></i>NCSAA CHAMPIONSHIP SERIES</div><h1>CUL-DE-<br><em>SMACK</em></h1><p>Competitive backyard batting.</p><div class="titlebuttons">${button('modes','Play ball <b>↗</b>','primary') }${button('season','HOA Season <b>→</b>','secondary')}</div><nav>${button('learn','First return','link') }${button('garage','Upgrade garage','link') }${button('settings','Settings','link') }${button('credits','Credits','link')}</nav></section><div class="titlecaption"><strong>GREG MILLER</strong><span>“MEDIUM RARE” &nbsp; / &nbsp; GRILL DADS</span></div><footer class="crawl"><b>ON THE AIR</b><span>National Cul-de-Sac Athletic Association</span><i>EST. 1996</i></footer>`)
 }
 modes(){this.inSeason=false;const list=(['hot','launch','yard','cage'] as Mode[]).map((m,i)=>`<button class="eventrow" data-go="mode-${m}"><span class="eventno">${['HP','LD','YS','BC'][i]}</span><span><strong>${modes[m]}</strong><small>${notes[m]}</small></span><b>${m==='hot'||m==='yard'?'1–4P':'SOLO'} &nbsp; ↗</b></button>`).join('');this.set('modes',this.layout('Pick an event',list))}
 setup(){
  const solo=this.mode==='launch'||this.mode==='cage',count=solo?1:4;if(this.editSeat>=count)this.editSeat=0
  const i=this.editSeat,p=this.seats[i],r=roster[p.char],gearOpts=gearNames.map((g,n)=>`<option value="${n}" ${n===p.gear?'selected':''} ${!gearOpen(n,this.save.unlocks)?'disabled':''}>${g}${!gearOpen(n,this.save.unlocks)?' · locked':''}</option>`).join('')
  const all=arenas.filter(a=>a.mode===this.mode)
  const seats=Array.from({length:count},(_,k)=>button('seat-'+k,`<b>P${k+1}</b> ${roster[this.seats[k].char].first} <small>${this.devices[k]==='cpu'?'CPU':'LOCAL'}</small>`,'seat'+(k===i?' chosen':''))).join('')
  this.set('setup',this.layout(this.inSeason?'Season lineup':modes[this.mode],`<div class="setupgrid"><div><label>Venue<select id="venue" ${this.inSeason?'disabled':''}>${opts(all.map(a=>a.name),all.indexOf(this.arena))}</select></label>
   ${!solo?`<label>CPU difficulty<select id="tier">${opts(TIERS,this.tier)}</select></label>`:''}
   ${this.mode==='hot'&&!this.inSeason?`<label>Format<select id="format">${opts(['Four-player free-for-all','Two vs. two · P1/P3 and P2/P4'],+this.team)}</select></label>`:''}
   <div class="seatstrip">${seats}</div><label>P${i+1} controller<select id="device">${devices.map((d,j)=>`<option value="${d}" ${this.devices[i]===d?'selected':''} ${(d==='auto'&&i!==0)||(solo&&d==='cpu')?'disabled':''}>${names[j]}</option>`).join('')}</select></label></div>
   <div class="lineup"><span class="kicker">${cliques[Math.floor(p.char/3)]}</span><h2>${r.first}</h2><p>${r.bio}</p><label>Neighbor<select id="character">${opts(roster.map(v=>v.name),p.char)}</select></label><label>Swinger<select id="gear">${gearOpts}</select></label><div class="toolstrip gearstrip" role="group" aria-label="Swinger preview"><div class="toolslot"></div><div class="toolbtns">${gearNames.map((g,n)=>`<button data-go="gear-${n}" title="${g}" aria-label="${g}" aria-pressed="${n===p.gear}" ${!gearOpen(n,this.save.unlocks)?'disabled':''}></button>`).join('')}</div></div><div class="stats">${['RUN','PWR','CRV','CLT'].map((k,n)=>`<span>${k}<b>${r.stats[n]}</b></span>`).join('')}</div><small>${specials[Math.floor(p.char/3)]}</small></div></div><div class="cardfoot"><small>${this.mode==='launch'?'Loft · Power · Foil seam':this.mode==='cage'?'Aim · Time · Chain':this.team?'P1 + P3 against P2 + P4':'Empty seats play as CPU neighbors.'}</small>${button('start',this.mode==='launch'?'Take the tee ↗':'Start broadcast ↗','primary')}</div>`))
 }
 season(){
  const n=this.save.season,done=n>=10;this.inSeason=true
  const tiles=SEASON.map((a,i)=>`<li class="${i<n?'cleared':i===n?'active':''}"><b>${String(i+1).padStart(2,'0')}</b><span>${i===4?'Rival cul-de-sac':i===8?'Playoff semifinal':i===9?'Block Party Final':arenas[a].name}</span><em>${i<n?'FILED':i===n?'UP NEXT':''}</em></li>`).join('')
  this.set('season',this.layout('HOA Season',`<p class="intro">${done?'The golden lawn flamingo is yours.':'Ten blocks. One spray-painted golden lawn flamingo.'}</p><ol class="circuit">${tiles}</ol><div class="cardfoot"><small>Trophies on file &nbsp; ${this.save.flags}</small>${button(done?'season-new':'fixture',done?'Enter next season ↗':'Play block '+(n+1)+' ↗','primary')}</div>`))
 }
 garage(){
  const rows=upgrades.map((u,i)=>{const lv=this.save.upgrades[i],cost=upgradeCost[i]*(lv+1);return `<div class="shoprow"><div><strong>${u}</strong><small>${['Extra turf bounce','Longer flight clock','Faster tee release','More lift while gliding'][i]} · LV ${lv}/4</small></div><button data-go="buy-${i}" ${lv>=4||this.save.wallet<cost?'disabled':''}>${lv>=4?'Fully fitted':usd(cost)}</button></div>`}).join('')
  this.set('garage',this.layout('Upgrade garage',`<div class="account"><span>HOA FINE BOUNTY</span><strong>${usd(this.save.wallet)}</strong></div>${rows}<div class="cardfoot"><small>Earn bounty in Launch Day.</small>${button('mode-launch','Take the tee ↗','primary')}</div>`))
 }
 settings(from?:Screen){
  if(from)this.settingsFrom=from
  const s=this.save,sliders=(['master','music','sfx','shake'] as const).map((k,i)=>`<label class="slider">${['Master','Music','Sound effects','Camera shake'][i]}<input type="range" min="0" max="100" data-volume="${k}" value="${Math.round(s[k]*100)}"><output>${Math.round(s[k]*100)}%</output></label>`).join('')
  const pick=this.bindingSet,m=pick<2?s.keys[pick]:s.pads[pick-2]
  this.set('settings',this.layout('Broadcast settings',`<div class="settinggrid"><div>${sliders}<div class="toggles">${button('toggle-subs','Commentary subtitles <b>'+(s.subs?'On':'Off')+'</b>','option') }${button('toggle-tts','Spoken commentary <b>'+(s.tts?'On':'Off')+'</b>','option') }${button('toggle-guided','Solo return assist <b>'+(s.guided?'On':'Off')+'</b>','option') }${button('toggle-split','Multiplayer camera <b>'+(s.split?'Split':'Shared')+'</b>','option')}</div></div>
  <div class="rebind"><label>Rebind controls<select id="bindset">${opts(['Keyboard 1','Keyboard 2','Gamepad 1','Gamepad 2','Gamepad 3','Gamepad 4'],pick)}</select></label><div class="bindlist">${ACTIONS.map(a=>button('bind-'+a,`${a.replace(/([A-Z])/g,' $1')}<kbd>${shortKey(m[a])}</kbd>`,'bind')).join('')}</div></div></div><p class="statusnote" id="binding-note" aria-live="polite">WASD + J/K/I or arrows + Z/X/V for swing, bunt and dash. Space also swings.</p>`))
 }
 credits(){this.set('credits',this.layout('Broadcast credits','<div class="credits"><b>National Cul-de-Sac Athletic Association</b><p>Season coverage by Channel Six Sports. Skip calls the play. Barbara keeps the receipts.</p><p>The first sanctioned swing crossed the Hendersons’ pool in 1996. The county seismograph kept score.</p><hr><p>Game, original toy models, procedural sound and broadcast design by Codex for Ben Tan. Built with Three.js and cannon-es. Barlow Condensed and IBM Plex Mono are distributed under the SIL Open Font License.</p></div>'))}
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
 syncGear(){const gear=this.seats[this.editSeat].gear,sel=this.panel.querySelector<HTMLSelectElement>('#gear');if(sel)sel.value=String(gear);this.panel.querySelectorAll<HTMLElement>('.gearstrip button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===gear)))}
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
 pauseMenu(){this.paused=true;this.set('pause',this.layout('Time out',`<div class="pauselist">${button('resume','Resume play ↗','primary') }${button('settings','Broadcast settings','secondary') }${button('learn','Practice first return','secondary') }${button('shotlab','Practice swing &amp; bunt','secondary') }${button('rematch','Restart event','secondary') }${button('title','Return to title','link')}</div>`,'BROADCAST PAUSED',false))}
 pause(){if(this.screen==='play'){this.pauseMenu();return}if(this.screen==='pause'){this.paused=false;this.acc=0;this.hud()}}
 hud(){this.set('play',`<div class="scorebug"><div class="bugid"><b>06</b><span>SPORTS<br><i>LIVE</i></span></div><div class="bugtitle"><small>${this.arena.name}</small><strong>${this.inSeason?'HOA SEASON · '+(this.save.season+1):modes[this.mode]}</strong></div><div id="timer"></div></div><div id="cards"></div><button class="pauser" data-go="pause" aria-label="Pause game">Ⅱ</button><div id="modehud"></div><div id="boostline"></div><div id="callout"></div><div id="stamp"></div><div id="split-labels"></div><footer class="ticker"><b id="speaker">SKIP</b><span id="tickertext">First serve from the local association.</span></footer>`,false)
  this.hudEls={};for(const k of ['timer','cards','modehud','boostline','callout','stamp','speaker','tickertext','split-labels'])this.hudEls[k]=$('#'+k)
  const s=this.world.players.filter(p=>!p.seat.bot);this.hudEls['split-labels'].innerHTML=this.save.split&&s.length>1?s.map((p,i)=>`<small style="left:${i%2*50+1}%;top:${i?`${s.length>2?Math.floor(i/2)*50+12:14}%`:'max(13%,106px)'}">P${p.id+1} / ${roster[p.seat.char].first}</small>`).join(''):''
  this.field.keys=this.world.players.map(p=>p.seat.bot?{swing:'',bunt:''}:this.keyLabels(p.id))
  this.paintHUD()
 }
 paintHUD(){
  if(this.screen!=='play')return;const h=this.hudEls,w=this.world,b=w.balls.find(v=>v.active),p=w.players[0],cur=w instanceof Match&&w.curfew
  h.timer.textContent=w instanceof LaunchDay?(w.airborne?Math.max(0,w.balls[0].fuse).toFixed(1)+'s':'TEE'):cur?'CURFEW':clock(w instanceof BattingCage?w.timer:(w as Match).timer)
  if(w instanceof Match){h.cards.innerHTML=w.players.map((v,i)=>`<span class="pchip p${i} ${v.alive?'':'out'}"><b>P${i+1}</b>${roster[v.seat.char].first}<i>${v.lives} ${w instanceof YardSale?'LOT':'♥'}</i><u style="width:${v.clout*100}%"></u></span>`).join('')}
  h.boostline.textContent=w instanceof Match?w.players.filter(v=>!v.seat.bot).map(v=>{const boosts=activeBoosts(v);return boosts?'P'+(v.id+1)+' · '+boosts:''}).filter(Boolean).join('   /   '):''
  let teach=''
  if(w instanceof ShotLab){const p=w.players[0];h.modehud.innerHTML='<div class="meter"><small>SHOT PRACTICE</small><strong>'+(w.players[1]?.dizzy>0?'Rival stunned':p.flickReady?'Flick ready':w.lastShot==='bunt'?'Tap it short':'Drive it forward')+'</strong><span>'+(this.touch?'SWING drives · BUNT taps':'Z/J drive · X/K tap')+'<br>Hold swing for ¼ second to charge a flick.</span></div>'}
  else if(w instanceof Lesson){const stage=w.phase;if(h.modehud.dataset.stage!==stage){h.modehud.dataset.stage=stage;h.modehud.innerHTML=stage==='done'?'<div class="meter"><small>RULING / P2 LOSES A HEART</small><strong>That’s Hot Potato.</strong>'+button('from-lesson','Play the match ↗','primary')+button('shotlab','Practice swing &amp; bunt','link')+'</div>':'<div class="meter"><small>FIRST RETURN / P1 IN ORANGE</small><strong>'+({walk:'Move to the gold ring',receive:'Tap swing to return',safe:'You hit last. You’re safe.',done:''}[stage])+'</strong><span>'+((this.touch?{walk:'Drag the left stick.',receive:'Tap SWING.',safe:'Watch the other neighbor’s hearts.',done:''}:{walk:'Press → or D, or move your left stick.',receive:'Z, J, Space or the bottom face button.',safe:'Watch the other neighbor’s hearts.',done:''})[stage])+'</span>'+button('from-lesson','Skip to match','link')+'</div>'}}
  else if(w instanceof LaunchDay){
   if(!w.airborne){const lab=['LOFT ANGLE','SWING POWER','FOIL SWEET-SPOT'][w.beat];h.modehud.innerHTML=`<div class="meter"><small>TEE BOX &nbsp; ${w.beat+1}/3 &nbsp; · &nbsp; WIND ${w.wind>0?'→':'←'}</small><strong>${lab}</strong><div class="meterbar"><i style="left:${w.meter*100}%"></i></div><span>Release swing to lock</span></div>`}
   else{h.modehud.innerHTML=`<div class="distance"><b>${w.yards.toLocaleString()} <small>YD</small></b><span>${usd(w.damage)} DAMAGE &nbsp; · &nbsp; ${w.boosts} GRILL BOOSTS</span></div>`;teach=w.airAge<5?'HOLD TO GLIDE':''}
  }else if(w instanceof BattingCage){h.modehud.innerHTML=`<div class="distance"><b>${w.score.toLocaleString()} <small>PTS</small></b><span>COMBO ×${w.combo} &nbsp; · &nbsp; GARAGE ${w.garage}/3</span></div>`;teach=w.elapsed<6?'RETURN THE PITCH':''}
  else{const safe=b&&b.owner>=0?'P'+(b.owner+1)+' SAFE':'OPEN SERVE';h.modehud.innerHTML=b?`<div class="payload"><strong>${mph(b.speed)} <small>MPH</small></strong><span>${safe} &nbsp; · &nbsp; ${Math.max(0,b.fuse).toFixed(1)}s</span></div>`:'';teach=w.elapsed<5&&w instanceof YardSale?'PROTECT FIVE ASSETS':p.clout>=1&&!p.seat.bot?'SPECIAL IS READY':''}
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
   if(['bunt','special','chain','target','pickup','curfew','eliminated'].includes(e.type)){this.call=e.type==='target'?'TARGET CLEARED':e.type==='chain'?'GRILL CHAIN':e.type==='bunt'?'DROP-STOP BUNT':e.type==='curfew'?'NOISE-ORDINANCE CURFEW':e.type==='eliminated'?'PROPERTY-VALUE DEVALUATION':e.detail;this.callTo=this.wall+.9;this.callType='shout'}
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
  const lines=w instanceof LaunchDay?[['Property damage',usd(w.damage)],['Distance × damage',w.score.toLocaleString()],['Grill boosts',w.boosts],['Fine bounty','+'+usd(w.bounty)]]:w instanceof BattingCage?[['Longest combo','×'+w.best],['Targets hit',w.landed],['Time earned','+'+w.bonus+' sec'],['Garage panels',w.garage+'/3']]:[['Cul-de-Sac MVP',roster[p.seat.char].first],['Most HOA Violations',roster[best(q=>q.stat.violations).seat.char].first],['Biggest Crater',roster[best(q=>q.stat.biggest).seat.char].first],['Sweet-Spot Menace',roster[best(q=>q.stat.crits).seat.char].first]]
  this.paused=true;this.set('results',this.layout(title,`<div class="receipt"><div class="receiptline"><b>OFFICIAL RESULT</b><span>NCSAA / FORM 742</span></div>${lines.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>${this.lastUnlock?`<p class="statusnote">Gear approved · ${gearNames[this.lastUnlock-1]}</p>`:''}${this.inSeason&&this.save.season===10?'<p class="trophy">★ GOLDEN LAWN FLAMINGO ★</p>':''}${!this.saved?'<p>Browser storage is unavailable. This result is held for this session.</p>':''}<div class="resultbuttons">${this.inSeason?button('season','Season hub ↗','primary'):button('rematch','Instant rematch ↗','primary')}${w instanceof LaunchDay?button('garage','Upgrade garage','secondary'):''}${button('modes','Change event','secondary')}${button('title','Title desk','link')}</div>`,'COMPLIANCE BOARD / FINAL',false))
 }
 frame(now:number){const dt=Math.min(.10,(now-(this.last||now))/1000);this.last=now;this.wall+=dt;this.input.poll(this.wall)
  if(this.screen==='play'&&!this.paused){this.acc+=dt;while(this.acc>=DT){this.advance();this.acc-=DT}this.events();this.field.render(this.world,this.acc/DT,dt);if(this.wall>=this.nextHUD){this.nextHUD=this.wall+.065;this.paintHUD()}if(this.world.finished)this.results()}
  else if(this.screen==='title'||this.field.attract){this.field.render(this.attractWorld,1,dt)}
  if(this.screen==='setup')this.strip.frame(this.wall,this.seats[this.editSeat].gear)
  this.music.play(this.screen==='play'?(this.world instanceof Match&&this.world.curfew?'curfew':this.mode):'menu');requestAnimationFrame(t=>this.frame(t))
 }
}

