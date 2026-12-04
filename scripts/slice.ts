import { Match } from '../src/sim/match'
import { maple,seats } from '../src/maple'
let rallies=0,total=0,high=0,bunts=0,dashes=0,ends=0,violations=0,damage=0
for(let i=0;i<20;i++){const w=new Match({arena:maple,seats:seats(true,2+i%3),seed:i+1996});for(let n=0;!w.finished&&n<20000;n++)w.step()
 if(w.finished)ends++;rallies+=w.rallies.length;total+=w.rallies.reduce((a,b)=>a+b,0);high=Math.max(high,w.topRally);for(const p of w.players){bunts+=p.stat.bunts;dashes+=p.stat.dodges;violations+=p.stat.violations;damage+=p.stat.damage}}
console.log(JSON.stringify({games:20,ends,rallies,meanHits:total/rallies,high,bunts,dashes,violations,damage}));if(ends!==20||!bunts||!dashes||!violations||!damage)process.exitCode=1
