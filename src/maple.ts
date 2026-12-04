import data from './arenas/hotpotato_maple_court.json'
import type { Arena, Seat } from './sim/types'
export const maple=data as unknown as Arena
export const seats=(allBots=false,tier=2):Seat[]=>[0,3,6,9].map((char,i)=>({char,gear:0,bot:allBots||i>0,tier}))
