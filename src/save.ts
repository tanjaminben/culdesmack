import { clamp } from './sim/types'
export const ACTIONS=['up','down','left','right','aimUp','aimDown','aimLeft','aimRight','swing','bunt','dash','jump','special','pause'] as const
export type Action=typeof ACTIONS[number]
export type Binding=Record<Action,string>
export const defaultKeys:Binding[]=[
 {up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',aimUp:'KeyT',aimDown:'KeyG',aimLeft:'KeyF',aimRight:'KeyH',swing:'KeyJ',bunt:'KeyK',dash:'KeyI',jump:'KeyU',special:'KeyO',pause:'Escape'},
 {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',aimUp:'Numpad8',aimDown:'Numpad5',aimLeft:'Numpad4',aimRight:'Numpad6',swing:'Enter',bunt:'Slash',dash:'ShiftRight',jump:'Comma',special:'Quote',pause:'Backspace'}]
export const defaultPad:Binding={up:'a1-',down:'a1+',left:'a0-',right:'a0+',aimUp:'a3-',aimDown:'a3+',aimLeft:'a2-',aimRight:'a2+',swing:'b0',bunt:'b1',dash:'b7',jump:'b4',special:'b3',pause:'b9'}
export const KEY='ncsaa.cul-de-smack.v1'
export interface Saved {guided:boolean;learned:boolean;master:number;music:number;sfx:number;shake:number;subs:boolean;tts:boolean;split:boolean;keys:Binding[];pads:Binding[];wallet:number;upgrades:number[];unlocks:number;rounds:number;season:number;flags:number;bestYards:number;bestCombo:number;wins:number}
export function defaults():Saved{return {guided:true,learned:false,master:.73,music:.43,sfx:.84,shake:.6,subs:true,tts:false,split:false,keys:defaultKeys.map(k=>({...k})),pads:Array.from({length:4},()=>({...defaultPad})),wallet:0,upgrades:[0,0,0,0],unlocks:1,rounds:0,season:0,flags:0,bestYards:0,bestCombo:0,wins:0}}
export function readSave():Saved {const out=defaults();try{const v=JSON.parse(localStorage.getItem(KEY)??'{}')
 if(!v||typeof v!=='object')return out
 for(const k of ['master','music','sfx','shake'] as const)if(Number.isFinite(v[k]))out[k]=clamp(v[k],0,1)
 for(const k of ['wallet','rounds','flags','bestYards','bestCombo','wins'] as const)if(Number.isFinite(v[k]))out[k]=Math.max(0,Math.floor(v[k]))
 if(Number.isInteger(v.season))out.season=clamp(v.season,0,10);if(Number.isInteger(v.unlocks))out.unlocks=clamp(v.unlocks,1,6)
 for(const k of ['subs','tts','split','learned','guided'] as const)if(typeof v[k]==='boolean')out[k]=v[k]
 out.upgrades=out.upgrades.map((_,i)=>clamp(Math.floor(Number(v.upgrades?.[i])||0),0,4))
 for(const key of ['keys','pads'] as const)for(let i=0;i<out[key].length;i++)for(const action of ACTIONS){const s=v[key]?.[i]?.[action];if(typeof s==='string'&&s.length<32&&/^[A-Za-z0-9+-]+$/.test(s))out[key][i][action]=s}
 }catch{}return out}
export function writeSave(save:Saved){try{localStorage.setItem(KEY,JSON.stringify(save));return true}catch{return false}}
export const shortKey=(s:string)=>s.replace(/^Key/,'').replace(/^Arrow/,'').replace('ShiftLeft','L Shift').replace('ShiftRight','R Shift').replace('Numpad','Num ').replace('Backspace','Backspace')
