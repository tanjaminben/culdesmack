import type { Arena, PropDef } from './types'
import { Property, SimulationWorld } from './SimulationWorld'
export function dimensions(kind:string):[number,number,number]{
  switch(kind){
    case 'wagon':case 'truck':case 'cart':return [1.15,.87,2.05]
    case 'gazebo':case 'clubhouse':case 'snack':return [1.65,1.4,1.65]
    case 'pool':case 'trampoline':case 'fountain':case 'pond':return [1.85,.42,1.85]
    case 'deck':case 'ramp':case 'slide':return [1.9,.35,1.48]
    case 'hedge':case 'frame':case 'fence':return [1.4,.68,.32]
    case 'screen':case 'scoreboard':return [2.2,1.65,.3]
    default:return [.65,.75,.65]
  }
}
export class ArenaCompiler{
  static build(json:Arena,world:SimulationWorld){
    if(json.schemaVersion!=='1.0'||!json.spawns.length||json.bounds.width<4)throw new Error('Invalid NCSAA venue: '+json.id)
    for(const def of json.props)this.add(def,world)
  }
  static add(def:PropDef,world:SimulationWorld){
    const p=new Property(def);world.props.push(p)
    if(world.arena.mode==='launch'||world.arena.mode==='cage')return p
    const [rx,ry,rz]=dimensions(def.prefab)
    p.body=world.box(p.x,p.y+ry,p.z,rx,ry,rz);p.body.quaternion.setFromEuler(0,def.yaw??0,0);p.body.aabbNeedsUpdate=true
    return p
  }
}
