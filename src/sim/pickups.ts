import type { Player } from './SimulationWorld'
import type { Arena } from './types'

export const boosts=[
 {name:'Big Swing',seconds:8,respawn:15,color:'#ffd257'},
 {name:'Energy Drink',seconds:7,respawn:13,color:'#66e0de'},
 {name:'Oven Mitt',seconds:12,respawn:19,color:'#ff9873'}
] as const

export class CourtPickup{
 cooldown=0
 constructor(public readonly kind:number,public readonly x:number,public readonly z:number){}
}

export function makePickups(arena:Arena){
 const hx=arena.bounds.width/2,hz=arena.bounds.length/2
 const position=arena.mode==='yard'?[[-.21,.10],[.23,-.10],[0,-.39]]:[[-.20,.27],[.22,.03],[-.06,-.33]]
 return position.map(([x,z],i)=>new CourtPickup(i,x*hx,z*hz))
}
export function activeBoosts(p:Player){
 const status:string[]=[]
 if(p.bigSwing>0)status.push('Big Swing '+Math.ceil(p.bigSwing)+'s')
 if(p.rush>0)status.push('Energy '+Math.ceil(p.rush)+'s')
 if(p.mitt>0)status.push('Oven Mitt '+Math.ceil(p.mitt)+'s')
 return status.join('  ·  ')
}
