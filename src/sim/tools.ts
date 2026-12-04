// Every tool swings, bunts and dashes the same way. Only three numbers differ, each rated 1 to 5,
// and every row adds up to nine, so a tool is a trade and never an upgrade.
export interface Tool { name:string; short:string; power:number; reach:number; speed:number }
export const tools:Tool[]=[
 {name:'Aluminum Little League Bat',short:'Bat',power:3,reach:3,speed:3},
 {name:'Oversized 90s Tennis Racquet',short:'Racquet',power:2,reach:4,speed:3},
 {name:'12-Inch Cast-Iron Skillet',short:'Pan',power:5,reach:2,speed:2},
 {name:'Titanium Golf Driver',short:'Driver',power:4,reach:4,speed:1},
 {name:'Concrete-Filled Wiffle Bat',short:'Wiffle',power:5,reach:3,speed:1},
 {name:'Foam Pool Noodle',short:'Noodle',power:1,reach:5,speed:3},
 {name:'Rubber Chicken',short:'Chicken',power:2,reach:2,speed:5},
 {name:'Barbecue Spatula',short:'Spatula',power:1,reach:3,speed:5}
]
// A rating of 3 is the game's baseline feel. Each step is a small, readable nudge.
const tuned=tools.map(t=>({
 /** Multiplies the speed a swing puts on the potato. */
 power:1+(t.power-3)*.04,
 /** Multiplies how far a swing connects. */
 reach:1+(t.reach-3)*.05,
 /** Seconds before the next swing or bunt. */
 recovery:.30-(t.speed-3)*.04
}))
export const toolOf=(gear:number)=>tuned[gear]??tuned[0]
