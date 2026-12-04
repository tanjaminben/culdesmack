import * as T from 'three'
import { SimulationWorld } from './sim/SimulationWorld'
import { DT, mph, practice } from './sim/types'
import { Sound } from './sound'
export function startPractice(){
  const canvas=document.querySelector<HTMLCanvasElement>('#field')!,ui=document.querySelector<HTMLElement>('#ui')!
  ui.innerHTML='<div class="bench"><small>NCSAA / BATTING LAB</small><h1>ONE YARD, ONE SPUD</h1><span id="reading"></span><p>Hold & release Space · K bunt · WASD run · Shift dash</p><button id="fast">Serve 120 mph</button> <a href="./">Broadcast desk</a></div>'
  const sound=new Sound(),world=new SimulationWorld({arena:practice,seats:[{char:0,gear:0,bot:false,tier:2}],seed:96})
  const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  const scene=new T.Scene();scene.background=new T.Color('#cededc')
  const camera=new T.PerspectiveCamera(37,1,.1,200);camera.position.set(0,23,31);camera.lookAt(0,0,0)
  scene.add(new T.HemisphereLight(0xffffff,0x65756b,2));const light=new T.DirectionalLight(0xfff0cb,2);light.position.set(10,30,12);scene.add(light)
  const mesh=(g:T.BufferGeometry,color:string)=>{const o=new T.Mesh(g,new T.MeshStandardMaterial({color}));scene.add(o);return o}
  const floor=mesh(new T.BoxGeometry(24,.35,22),'#729981');floor.position.y=-.2
  for(const z of [-11,11]){const fence=mesh(new T.BoxGeometry(24,.5,.24),'#dfd6be');fence.position.set(0,.22,z)}
  for(const x of [-12,12]){const fence=mesh(new T.BoxGeometry(.24,.5,22),'#dfd6be');fence.position.set(x,.22,0)}
  const player=mesh(new T.CapsuleGeometry(.55,1,4,8),'#dd552b'),bat=mesh(new T.CapsuleGeometry(.12,1.4,3,8),'#ebeae2')
  const potato=mesh(new T.IcosahedronGeometry(.64,1),'#dbe7ee');potato.scale.z=1.28;potato.material.metalness=.4
  const ring=mesh(new T.TorusGeometry(.91,.07,5,36),'#ffdb00');ring.rotation.x=-Math.PI/2
  const blast=mesh(new T.TorusGeometry(1,.08,8,40),'#ff4823');blast.rotation.x=-Math.PI/2;blast.visible=false
  const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(.16),new T.MeshBasicMaterial({color:'#fff3a5'}),32);scene.add(sparks);const dummy=new T.Object3D()
  const keys=new Set<string>(),p=world.players[0],note=document.querySelector('#reading')!,c=p.input;let swing=false,bunt=false,dash=false,acc=0,last=0,serial=0,fx=0,ox=0,oz=0,caption='Receive the serve',fired=0
  addEventListener('keydown',e=>{keys.add(e.code);sound.open();if(e.repeat)return;if(e.code==='KeyK')bunt=true;if(e.code==='ShiftLeft')dash=true;if(e.code==='Space')e.preventDefault()})
  addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')swing=true});addEventListener('blur',()=>keys.clear())
  document.querySelector('#fast')!.addEventListener('click',()=>{sound.open();for(const b of world.balls)if(b.active)world.retire(b);world.options.practiceSpeed=120/2.23694;world.serveIn=.65;caption='120 MPH INBOUND'})
  function frame(now:number){
    acc+=Math.min(.1,(now-(last||now))/1000);last=now
    while(acc>=DT){c.x=+keys.has('KeyD')-+keys.has('KeyA');c.z=+keys.has('KeyS')-+keys.has('KeyW');c.hold=keys.has('Space');c.swing=swing;c.bunt=bunt;c.dash=dash
      const thawed=world.freeze<=0;world.step();if(thawed)swing=bunt=dash=false;acc-=DT}
    while(serial<world.serial){const e=world.event(++serial);sound.event(e);if(['crit','hit','bunt','blast'].includes(e.type)){caption=e.type==='blast'?'THERMAL VIOLATION':e.type.toUpperCase()+' / '+e.value+' MPH';fx=1;ox=e.x;oz=e.z;fired++;canvas.animate([{filter:'brightness(1.6)'},{filter:'brightness(1)'}],170)}}
    const b=world.balls[0];player.position.set(p.x,1+p.y,p.z);bat.rotation.z=-1.05+Math.sin(p.swing/.32*Math.PI)*2.7;bat.position.set(p.x+.65,1.5,p.z)
    potato.visible=ring.visible=b.active;potato.position.copy(b.pos);potato.rotation.x+=.07;ring.position.set(b.pos.x,.04,b.pos.z)
    fx=Math.max(0,fx-.026);blast.visible=fx>0;blast.position.set(ox,.08,oz);blast.scale.setScalar(1+(1-fx)*7);sparks.count=fx>0?32:0
    for(let i=0;i<sparks.count;i++){dummy.position.set(ox+Math.cos(i*2.4)*(1-fx)*7,fx*Math.sin((1-fx)*3)*3,oz+Math.sin(i*2.4)*(1-fx)*7);dummy.scale.setScalar(fx);dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix)}sparks.instanceMatrix.needsUpdate=true
    note.textContent=caption+'  •  '+(b.active?mph(b.speed)+' MPH  /  '+Math.max(0,b.fuse).toFixed(1)+' SEC':'NEXT SERVE')
    if(canvas.width!==Math.round(innerWidth*renderer.getPixelRatio())||canvas.height!==Math.round(innerHeight*renderer.getPixelRatio())){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
    renderer.render(scene,camera);requestAnimationFrame(frame)
  }
  Object.assign(window,{ncsaaPractice:{world,sound,get impacts(){return fired}}});requestAnimationFrame(frame)
}
