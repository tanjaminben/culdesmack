import { ACTIONS, defaultKeys, defaultPad, type Action, type Binding, type Saved } from './save'
import { command, type Command } from './sim/types'
type Capture={device:'keys'|'pads';seat:number;action:Action;armed:boolean;callback:()=>void}
const actions:Action[]=['swing','bunt','dash','jump','special','pause']
export class Controls {
 held=new Set<string>();down=new Set<string>();up=new Set<string>();mouse=false;mouseBunt=false;mouseRelease=false;focusGame=false;twoKeys=false
 caps:Capture|null=null;padIndex:number[]=[];prev:Record<string,boolean>[]=Array.from({length:4},()=>({}));press:Record<string,boolean>[]=Array.from({length:4},()=>({}));release:boolean[]=[false,false,false,false]
 onPause=()=>{};onGesture=()=>{};onBack=()=>{};onPadLost=()=>{};menuAt=0;menuDown=false
 constructor(public save:Saved,public surface:HTMLCanvasElement){
  addEventListener('keydown',e=>{
   this.onGesture();if(this.caps){e.preventDefault();if(this.caps.device==='keys'){const cap=this.caps;if(e.code==='Escape'&&cap.action!=='pause'){this.caps=null;cap.callback();return}this.bind(this.save.keys[cap.seat],cap.action,e.code);this.caps=null;cap.callback()}return}
   if(!this.focusGame){if(e.code==='Escape'){e.preventDefault();this.onBack()}if(['ArrowDown','ArrowUp'].includes(e.code)&&!(e.target instanceof HTMLSelectElement)&&!(e.target instanceof HTMLInputElement)){e.preventDefault();this.navigate(e.code==='ArrowDown'?1:-1)}return}
   if(e.repeat)return
   this.held.add(e.code);this.down.add(e.code);e.preventDefault()
   if(e.code===this.save.keys[0].pause||(this.twoKeys&&e.code===this.save.keys[1].pause))this.onPause()
  })
  addEventListener('keyup',e=>{this.held.delete(e.code);if(this.focusGame){this.up.add(e.code);if(e.code==='Space')e.preventDefault()}})
  surface.addEventListener('pointerdown',e=>{this.onGesture();if(!this.focusGame)return;if(e.button===0)this.mouse=true;if(e.button===2)this.mouseBunt=true})
  addEventListener('pointerup',e=>{if(e.button===0&&this.mouse){this.mouseRelease=true;this.mouse=false}})
  surface.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',()=>{this.clear();if(this.focusGame)this.onPause()})
  addEventListener('gamepaddisconnected',()=>{if(this.focusGame)this.onPadLost()})
 }
 bind(map:Binding,action:Action,value:string){const previous=map[action];for(const a of ACTIONS)if(a!==action&&map[a]===value)map[a]=previous;map[action]=value}
 clear(){this.held.clear();this.up.clear();this.down.clear();this.mouse=this.mouseBunt=this.mouseRelease=false;for(let i=0;i<4;i++){this.press[i]={};this.release[i]=false}}
 navigate(direction:number){const list=Array.from(document.querySelectorAll<HTMLElement>('#ui button:not(:disabled),#ui select,#ui input,#ui a[href]')).filter(e=>e.offsetWidth&&e.offsetHeight)
   if(!list.length)return;const i=list.indexOf(document.activeElement as HTMLElement);list[(i+direction+list.length)%list.length].focus()}
 analog(pad:Gamepad|undefined,key:string){if(!pad)return 0;if(key[0]==='b')return pad.buttons[Number(key.slice(1))]?.value??0;const v=pad.axes[Number(key.slice(1,-1))]??0;return Math.max(0,v*(key.endsWith('-')?-1:1))}
 poll(now:number){
  const gp=navigator.getGamepads?.()??[];this.padIndex.length=0;for(let i=0;i<gp.length;i++)if(gp[i])this.padIndex.push(i)
  let menuAction='',menuPad:Gamepad|undefined
  for(let i=0;i<this.padIndex.length&&i<4;i++){const pad=gp[this.padIndex[i]]!,map=this.save.pads[i],prev=this.prev[i]
   if(this.caps?.device==='pads'){const cap=this.caps;if(i!==cap.seat)continue;let val='';for(let j=0;j<pad.buttons.length;j++)if(pad.buttons[j].pressed){val='b'+j;break}
    if(!val)for(let j=0;j<pad.axes.length;j++)if(Math.abs(pad.axes[j])>.7){val='a'+j+(pad.axes[j]>0?'+':'-');break}
    if(!val)cap.armed=true;if(val&&cap.armed){this.bind(this.save.pads[cap.seat],cap.action,val);this.caps=null;cap.callback()}continue}
   for(const a of actions){let held=this.analog(pad,map[a])>.45;if(a==='dash'&&map.dash===defaultPad.dash)held=held||!!pad.buttons[6]?.pressed
    if(held&&!prev[a]){this.press[i][a]=true;this.onGesture();if(a==='pause'&&this.focusGame)this.onPause()}
    if(!held&&prev[a]&&a==='swing')this.release[i]=true;prev[a]=held}
   if(!menuPad)menuPad=pad
  }
  if(!this.focusGame&&!this.caps&&menuPad){const p=menuPad;if(p.buttons[0]?.pressed||p.buttons[9]?.pressed)menuAction='ok';else if(p.buttons[1]?.pressed)menuAction='back';else if((p.axes[1]??0)>.6||p.buttons[13]?.pressed)menuAction='down';else if((p.axes[1]??0)<-.6||p.buttons[12]?.pressed)menuAction='up';else if((p.axes[0]??0)>.6||p.buttons[15]?.pressed)menuAction='right';else if((p.axes[0]??0)<-.6||p.buttons[14]?.pressed)menuAction='left'
   if(menuAction&&(!this.menuDown||((menuAction!=='ok'&&menuAction!=='back')&&now>this.menuAt))){this.onGesture();this.menuAt=now+.25;const el=document.activeElement as HTMLElement
    if(menuAction==='ok'){if(el?.matches('#ui button,#ui a'))el.click();else this.navigate(1)}
    else if(menuAction==='back')this.onBack()
    else if(el instanceof HTMLSelectElement&&['left','right'].includes(menuAction)){el.selectedIndex=(el.selectedIndex+(menuAction==='right'?1:-1)+el.length)%el.length;el.dispatchEvent(new Event('change',{bubbles:true}))}
    else if(el instanceof HTMLInputElement&&el.type==='range'&&['left','right'].includes(menuAction)){el.value=String(+el.value+(menuAction==='right'?5:-5));el.dispatchEvent(new Event('input',{bubbles:true}))}else this.navigate(['down','right'].includes(menuAction)?1:-1)}
   this.menuDown=!!menuAction}
 }
 sample(seat:number,device:string,c:Command){
  const key=device==='keys2'?1:device==='keys1'||device==='auto'?0:-1,pad=device.startsWith('pad')?Number(device.slice(3)):device==='auto'?0:-1
  const k=this.save.keys[Math.max(key,0)],m=this.save.pads[Math.max(pad,0)],g=pad>=0?navigator.getGamepads?.()[this.padIndex[pad]]??undefined:undefined
  const aliases:Partial<Record<Action,string>>={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',swing:'KeyZ',bunt:'KeyX',dash:'KeyV',jump:'KeyN',special:'KeyB'}
  const keyDown=(set:Set<string>,a:Action)=>key>=0&&(set.has(k[a])||(key===0&&k[a]===defaultKeys[0][a]&&((a==='swing'&&set.has('Space'))||(!this.twoKeys&&!!aliases[a]&&set.has(aliases[a]!)))))
  const val=(a:Action)=>Math.max(keyDown(this.held,a)?1:0,this.analog(g,m[a]))
  const edge=(a:Action)=>!!(keyDown(this.down,a)||(pad>=0&&this.press[pad][a]))
  c.x=val('right')-val('left');c.z=val('down')-val('up')
  // The arrow layout frees the left hand for Z, X and V in single-keyboard play.
  if(Math.abs(c.x)<.14)c.x=0;if(Math.abs(c.z)<.14)c.z=0
  c.aimX=val('aimRight')-val('aimLeft');c.aimZ=val('aimDown')-val('aimUp')
  c.hold=val('swing')>.45||(seat===0&&this.mouse);c.swing=keyDown(this.up,'swing')||(pad>=0&&this.release[pad])||(seat===0&&this.mouseRelease)
  c.bunt=edge('bunt')||(seat===0&&this.mouseBunt);c.dash=edge('dash');c.jump=edge('jump');c.special=edge('special')
 }
 consumed(){this.down.clear();this.up.clear();this.mouseRelease=this.mouseBunt=false;for(let i=0;i<4;i++){for(const k of Object.keys(this.press[i]))this.press[i][k]=false;this.release[i]=false}}
}
