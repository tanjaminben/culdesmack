// The tool selector's live preview: the real tool models side by side, turning slowly.
// The chosen tool grows and takes practice swings, so the choice shows what it does before the match.
import * as T from 'three'
import { gearModel } from './cast'

const CELL=1.7,HEIGHT=2.15
export class ToolStrip{
 canvas=document.createElement('canvas')
 private renderer:T.WebGLRenderer;private scene=new T.Scene();private camera:T.OrthographicCamera;private tools:T.Group[]=[];private width=0
 constructor(public gears:number[]){
  this.canvas.className='toolcanvas';this.canvas.setAttribute('aria-hidden','true')
  this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:true});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15
  this.scene.add(new T.HemisphereLight('#f4fbff','#58705a',1.25));const sun=new T.DirectionalLight('#fff3d6',1.6);sun.position.set(2,4,5);this.scene.add(sun)
  this.camera=new T.OrthographicCamera(-CELL/2,CELL*(gears.length-.5),HEIGHT/2,-HEIGHT/2,.1,20);this.camera.position.z=8
  gears.forEach((gear,i)=>{const pivot=new T.Group(),model=gearModel(gear).clone();model.position.y=-.95;pivot.add(model);pivot.position.x=i*CELL;this.scene.add(pivot);this.tools.push(pivot)})
 }
 /** Draws one frame. `chosen` is the selected gear id. */
 frame(time:number,chosen:number){
  const w=this.canvas.clientWidth;if(!w)return
  if(w!==this.width){this.width=w;this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setSize(w,Math.round(w*HEIGHT/(CELL*this.gears.length)),false)}
  this.tools.forEach((tool,i)=>{const on=this.gears[i]===chosen,beat=(time*1.1+i*.13)%1.6,swing=on&&beat<.42?Math.sin(beat/.42*Math.PI):0
   tool.rotation.set(0,on?swing*-2.2:time*.7+i,.5-swing*1.25);tool.scale.setScalar(on?.98:.72)})
  this.renderer.render(this.scene,this.camera)
 }
 dispose(){this.renderer.dispose();this.canvas.remove()}
}
