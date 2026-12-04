// Thumb controls for phones and tablets. The pad emits the same key codes a keyboard does,
// so the exhibition and the full game read it through their existing input paths.
const CODES={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',swing:'KeyZ',bunt:'KeyX',dash:'KeyV',special:'KeyB'}
type Key=keyof typeof CODES

/** True on a touch-first device, or when ?touch forces the pad for testing. */
export const touchPlay=()=>new URLSearchParams(location.search).has('touch')||matchMedia('(pointer:coarse)').matches
const send=(type:'keydown'|'keyup',code:string)=>dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))

export class TouchPad{
 root=document.createElement('div')
 private held=new Set<Key>();private stick=-1;private ox=0;private oy=0;private base:HTMLElement;private knob:HTMLElement
 constructor(parent:HTMLElement,special=false){
  const r=this.root;r.className='touchpad';r.hidden=true
  r.innerHTML='<div class="stickzone"><i class="stickbase"><b class="stickknob"></b></i></div>'
   +'<div class="tbtn tswing" data-key="swing">SWING</div><div class="tbtn tbunt" data-key="bunt">BUNT</div><div class="tbtn tdash" data-key="dash">DASH</div>'
   +(special?'<div class="tbtn tspecial" data-key="special">SPECIAL</div>':'')
  parent.append(r);this.base=r.querySelector('.stickbase')!;this.knob=r.querySelector('.stickknob')!
  const zone=r.querySelector<HTMLElement>('.stickzone')!
  zone.addEventListener('pointerdown',e=>{if(this.stick>=0)return;e.preventDefault();this.stick=e.pointerId;zone.setPointerCapture(e.pointerId);const box=zone.getBoundingClientRect();this.ox=e.clientX;this.oy=e.clientY;this.base.style.left=e.clientX-box.left-56+'px';this.base.style.top=e.clientY-box.top-56+'px';this.base.style.bottom='auto';this.steer(0,0)})
  zone.addEventListener('pointermove',e=>{if(e.pointerId===this.stick)this.steer(e.clientX-this.ox,e.clientY-this.oy)})
  const drop=(e:PointerEvent)=>{if(e.pointerId!==this.stick)return;this.stick=-1;this.steer(0,0);this.base.style.left=this.base.style.top=this.base.style.bottom=''}
  zone.addEventListener('pointerup',drop);zone.addEventListener('pointercancel',drop)
  for(const b of r.querySelectorAll<HTMLElement>('.tbtn')){const key=b.dataset.key as Key
   b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.dataset.on='true';this.set(key,true)})
   const up=()=>{b.dataset.on='false';this.set(key,false)};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up)}
  r.addEventListener('contextmenu',e=>e.preventDefault())
 }
 /** Eight-way steering from the thumb's offset, with a small dead zone. */
 private steer(dx:number,dy:number){
  const len=Math.hypot(dx,dy),live=len>12,x=live?dx/len:0,y=live?dy/len:0,pull=Math.min(len,40)
  this.knob.style.transform=`translate(${x*pull}px,${y*pull}px)`
  this.set('right',x>.38);this.set('left',x<-.38);this.set('down',y>.38);this.set('up',y<-.38)
 }
 private set(key:Key,on:boolean){if(on===this.held.has(key))return;if(on)this.held.add(key);else this.held.delete(key);send(on?'keydown':'keyup',CODES[key])}
 /** Shows the pad during play and releases every held control when it hides. */
 show(on:boolean){if(this.root.hidden===!on)return;this.root.hidden=!on;if(!on){for(const key of [...this.held])this.set(key,false);this.stick=-1;this.knob.style.transform='';for(const b of this.root.querySelectorAll<HTMLElement>('.tbtn'))b.dataset.on='false'}}
}
