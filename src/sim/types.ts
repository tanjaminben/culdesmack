export type Mode = 'practice' | 'hot' | 'launch' | 'yard' | 'cage'
export type Point = [number, number, number]
export type Shot = 'swing' | 'bunt'
export type Payload = 'russet' | 'soda' | 'pot' | 'tank' | 'casserole'
export const DT = 1 / 60
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
export function fuseRate(hits:number){return 1+Math.min(.4,hits*.042)+Math.min(1,Math.max(0,hits-6)*.12)}
export const mph = (ms: number) => Math.round(ms * 2.23694)
export function generator(seed: number) {
  let s = seed >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}
export interface Command {
  x: number; z: number; aimX: number; aimZ: number
  hold: boolean; swing: boolean; bunt: boolean; dash: boolean; jump: boolean; special: boolean
}
export const command = (): Command => ({ x:0,z:0,aimX:0,aimZ:0,hold:false,swing:false,bunt:false,dash:false,jump:false,special:false })
export interface PropDef { prefab: string; pos: Point; yaw?: number; destructible?: boolean; fineValue?: number; chainExplosion?: boolean; bounceForce?: number; yard?: number; motion?: number }
export interface Hazard { type: string; pos: Point; radius: number; slowFactor?: number }
export interface Arena { schemaVersion: string; id: string; name: string; mode: Mode; theme: string; bounds: {width:number;length:number;fenceHeight:number;radius?:number}; spawns:{pos:Point;yaw:number}[]; props:PropDef[]; hazards:Hazard[]; modeConfig:Record<string,any> }
export interface Seat { char:number; gear:number; bot:boolean; tier:number }
export interface Options { arena:Arena; seats:Seat[]; seed:number; teams?:boolean; guided?:boolean; fieldPickups?:boolean; upgrades?:number[]; practiceSpeed?:number }
export interface GameEvent { serial:number; type:string; x:number; y:number; z:number; who:number; value:number; detail:string }
export interface Stats { hits:number; crits:number; bunts:number; dodges:number; damage:number; violations:number; biggest:number; peak:number; specials:number }
export const stats=():Stats=>({hits:0,crits:0,bunts:0,dodges:0,damage:0,violations:0,biggest:0,peak:0,specials:0})
export const practice:Arena={schemaVersion:'1.0',id:'practice',name:'One Yard, One Spud',mode:'practice',theme:'practice',bounds:{width:24,length:22,fenceHeight:3},spawns:[{pos:[0,0,5],yaw:Math.PI}],props:[],hazards:[],modeConfig:{defaultFuseSec:5.5,payloadPool:['russet']}}
