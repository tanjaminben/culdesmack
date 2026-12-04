// Head-and-shoulders portraits of the twelve neighbors, rendered once from the real toy models.
// Menus and the scoreboard use them, so a face on a chip is the same face that is on the court.
import * as T from 'three'
import { actor } from './cast'

const SIZE=160
let cache:string[]|undefined
/** Transparent PNG data URLs, one per roster id. Empty strings if WebGL is unavailable. */
export function portraits(count=12){
 if(cache)return cache
 try{
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(SIZE,SIZE,false)
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.82,.82,.82,-.82,.1,20);camera.position.set(1.1,2.25,6);camera.lookAt(0,1.98,0)
  scene.add(new T.HemisphereLight('#f4fbff','#6f8a70',1.35));const sun=new T.DirectionalLight('#fff3d6',1.7);sun.position.set(2.5,4,5);scene.add(sun)
  cache=Array.from({length:count},(_,id)=>{
   const a=actor(id,0);a.arm.visible=a.off.visible=false;a.root.rotation.y=.32;scene.add(a.root);renderer.render(scene,camera)
   const url=renderer.domElement.toDataURL('image/png');scene.remove(a.root);return url
  })
  renderer.dispose();renderer.forceContextLoss()
 }catch{cache=Array.from({length:count},()=>'')}
 return cache
}
/** An <img> for one neighbor, or an empty holder when portraits could not be drawn. */
export const face=(id:number,cls='face')=>{const url=portraits()[id];return url?`<img class="${cls}" src="${url}" alt="" draggable="false">`:`<span class="${cls}"></span>`}
