import * as T from 'three'
import { Builder, model } from './kit'
import type { Payload } from '../sim/types'
export const COLORS=['#e46538','#227eae','#b78029','#985ca6']
const SKIN=['#e5a97d','#eac19d','#ac7654','#f0bb93','#c1a17d','#d6a583','#a9684d','#e0b38e','#ba7f5e','#e8b180','#875a41','#d5ab91']
const CLOTH=['#e36840','#77ad76','#c94436','#548b9e','#7d9670','#7d75aa','#ebae47','#47a79a','#d3648d','#7796ba','#ab71b6','#9bb8a2']
const HAIR=['#674431','#774b38','#40392d','#b67a47','#a49a87','#413a36','#493b32','#9b6847','#5d3a2e','#704a33','#3b302d','#cfcec0']
export function gearModel(i:number){return model('gear'+i,b=>{
 const ink='#283731',metal='#d1dce1'
 b.tube(0,.26,0,.135,.63,ink).ball(0,-.055,0,.23,.1,.23,ink)
 if(i===0||i===4||i===5){const c=i===0?metal:i===4?'#e9c75b':'#ed75ab';b.beam(0,.51,0,.03,.97,0,.17,c);b.add('box',.035,1.37,0,i===5?.31:.255,i===5?1.22:1.06,i===5?.32:.25,c,0,0,i===5?-.09:0,i===0?'metal':'paint');b.ball(.04,1.89,0,.25,.12,.25,c);b.tube(0,.74,0,.19,.13,i===0?'#be4435':ink)}
 if(i===1){b.beam(0,.51,0,-.27,.96,0,.07,ink);b.beam(0,.51,0,.27,.96,0,.07,ink);b.add('ring',0,1.31,0,1.02,1.30,1,'#de6a40');for(let j=-2;j<=2;j++){const s=.39*Math.sqrt(1-(j*.16/.49)**2);b.beam(j*.15,1.31-s,0,j*.15,1.31+s,0,.025,'#fff2b7');b.beam(-s,1.31+j*.17,0,s,1.31+j*.17,0,.025,'#fff2b7')}}
 if(i===2){b.box(0,.72,0,.18,.53,.14,ink);b.add('tube',0,1.27,0,.96,.18,.96,'#36413e',Math.PI/2);b.add('ring',0,1.27,.12,1.04,1.04,1,'#65716b')}
 if(i===6){const yellow='#ffd448',orange='#f18b29';b.ball(0,.78,0,.48,.94,.51,yellow).beam(.04,1.03,0,.21,1.72,0,.20,yellow).ball(.23,1.8,.03,.39,.37,.38,yellow)
   b.add('cone',.24,1.8,.29,.27,.42,.26,orange,Math.PI/2);b.ball(.24,1.64,.19,.15,.28,.16,'#e64835')
   for(const x of [.08,.36])b.ball(x,1.86,.14,.085,.091,.08,'#27392d')
   for(let n=0;n<3;n++)b.ball(.1+n*.09,2.01+n%2*.05,0,.14,.19,.12,'#d94130')
   for(const s of [-1,1]){b.ball(s*.24,.85,-.02,.17,.49,.24,'#e8a72b');b.beam(s*.09,.46,0,s*.2,.19,.07,.09,orange);b.box(s*.20,.18,.13,.22,.08,.25,orange)}}
 if(i===7){const silver='#d0dce0';b.box(0,.29,0,.20,.70,.18,'#344c45');b.ball(0,.33,.096,.060,.060,.026,'#d7d7c4')
  b.beam(0,.59,0,0,1.16,.08,.09,silver);b.box(0,1.19,.08,.53,.19,.085,silver,0,'metal');b.box(0,1.88,.08,.57,.12,.085,silver,0,'metal')
  for(const x of [-.25,-.085,.085,.25])b.box(x,1.54,.08,.073,.66,.087,silver,0,'metal')}
 if(i===3){b.tube(0,1.12,0,.074,1.35,metal);b.box(.16,1.83,0,.54,.26,.34,'#b7a372',-.12,'metal')}
})}
export function payloadModel(kind:Payload){return model('pay'+kind,b=>{
 if(kind==='russet'){b.add('facet',0,0,0,1.05,.83,1.29,'#f7fbff',.1,.32,-.14,'foil');b.box(.07,.38,.05,.44,.11,.29,'#b43926');b.ball(.07,.45,.05,.21,.1,.19,'#ffd941','lamp')}
 if(kind==='soda'){b.tube(0,0,0,.75,.9,'#a45c32');b.ball(0,.42,0,.74,.55,.74,'#8c572f');b.tube(0,-.02,0,.77,.38,'#fff0bc');b.tube(0,.74,0,.3,.17,'#e5653c')}
 if(kind==='pot'){b.add('tube',0,0,0,1,.75,1,'#d8e4e4',0,0,0,'metal');b.ball(0,.4,0,1.06,.25,1.06,'#394748');b.box(0,.07,.54,.48,.3,.06,'#2e4541');b.box(0,.57,0,.39,.14,.18,'#384240')}
 if(kind==='tank'){b.ball(0,.04,0,.97,1.25,.97,'#e7ecda');b.tube(0,-.58,0,.66,.18,'#78857b');b.add('ring',0,.72,0,.6,.51,.5,'#889a91');b.tube(0,.64,0,.15,.23,'#e5a446')}
 if(kind==='casserole'){b.box(0,-.05,0,1.25,.42,.86,'#eec6aa');b.box(0,.17,0,1.09,.1,.73,'#dba641');for(let i=0;i<8;i++)b.ball(Math.sin(i*2.2)*.44,.24,Math.cos(i*3.8)*.27,.13,.09,.12,'#8e9c52');for(const x of [-.7,.7])b.box(x,.06,0,.2,.12,.36,'#f9dbbe')}
})}
const starShape=new T.Shape();for(let n=0;n<10;n++){const a=n*Math.PI/5+Math.PI/2,r=n%2?.105:.25;if(n===0)starShape.moveTo(Math.cos(a)*r,Math.sin(a)*r);else starShape.lineTo(Math.cos(a)*r,Math.sin(a)*r)}starShape.closePath()
const starGeometry=new T.ExtrudeGeometry(starShape,{depth:.065,bevelEnabled:false}),starMaterial=new T.MeshBasicMaterial({color:'#fff142',side:T.DoubleSide})
export function actor(id:number,gear:number){
 const root=new T.Group(),torso=new T.Group(),swivel=new T.Group(),arm=new T.Group(),off=new T.Group(),legs=[new T.Group(),new T.Group()]
 const skin=SKIN[id],cloth=CLOTH[id],hair=HAIR[id],clique=Math.floor(id/3),width=id===2||id===11?1.15:1
 root.add(torso);torso.add(swivel);const body=model('body'+id,b=>{
   b.box(0,1.25,0,.83*width,.9,.55,cloth).box(0,.85,.015,.81*width,.19,.54,'#485445')
   b.add('box',-.16,1.61,.255,.29,.15,.08,'#f4e2b2',0,0,-.4);b.add('box',.16,1.61,.255,.29,.15,.08,'#f4e2b2',0,0,.4)
   b.tube(0,1.73,0,.31,.32,skin).box(0,2.02,.015,.68,.65,.60,skin)
   b.box(0,2.34,-.04,.72,.22,.63,hair).box(0,2.1,-.24,.66,.4,.18,hair)
   for(const x of [-.36,.36])b.ball(x,2.0,.015,.16,.23,.17,skin)
   b.box(0,2.01,.339,.19,.16,.17,skin);b.box(.02,1.861,.332,.23,.04,.036,'#845441',-.08)
   for(const x of [-.16,.16]){b.box(x,2.11,.321,.14,.097,.038,'#fff4d7');b.box(x+.013,2.11,.348,.061,.084,.028,'#293a32');b.box(x,2.206,.318,.20,.058,.054,hair,x<0?.10:-.13)}
   if([0,1,3,5,6,8,9].includes(id)){b.ball(0,2.39,-.02,.79,.32,.69,clique===0?'#e6dabc':cloth);b.box(0,2.35,id===9?-.34:.32,.73,.075,.40,clique===0?'#44785f':cloth);b.box(0,2.42,.30,.17,.1,.04,'#ffe59e')}
   if(id===0||id===2||id===11)b.box(0,1.92,.342,.35,.084,.072,hair)
   if(id===1||id===4){b.box(0,2.12,.355,.59,.17,.05,'#354946');b.box(0,2.14,.392,.43,.035,.03,'#91bebc')}
   if(clique===2||id===5||id===10)b.ball(0,2.09,-.38,.43,.53,.34,hair)
   if(id===0||id===2){b.box(0,1.14,.301,.57,.59,.06,id===2?'#f3ca74':'#eadaab');b.box(.02,1.15,.339,.36,.2,.05,'#9a7d52');b.beam(.38,.92,0,.42,1.21,.14,.071,'#b4c6bf')}
   if(clique===1){b.box(.12,1.34,.305,.22,.24,.04,'#f4ead1');b.box(.12,1.38,.335,.15,.045,.02,cloth)}
   if(id===11)b.box(0,1.16,.31,.65,.10,.1,'#637d70')
 });swivel.add(body.clone())
 for(let k=0;k<2;k++){const side=k?1:-1;const leg=legs[k];leg.position.set(side*.225,.85,0)
   leg.add(model('leg'+id,b=>{b.box(0,-.17,0,.37,.39,.43,clique===0?'#ccb085':clique===2?'#efe8cd':'#67767a');b.tube(0,-.46,0,.26,.3,skin);b.tube(0,-.59,0,.28,.19,'#f2eccc');b.box(0,-.73,.07,.38,.22,.56,'#fcf0d4').box(0,-.824,.07,.4,.073,.58,'#afad93');b.box(0,-.665,.23,.23,.038,.17,cloth)}).clone());root.add(leg)}
 const hand=(s:number)=>model('arm'+id+'_'+s,b=>{b.ball(0,-.06,0,.40,.42,.42,cloth);b.beam(0,-.15,0,s*.09,-.39,.12,.25,skin);b.beam(s*.09,-.39,.12,s*.04,-.47,.36,.22,skin);b.ball(s*.04,-.47,.36,.26,.26,.28,skin)})
 arm.position.set(-.46*width,1.52,0);arm.add(hand(-1).clone());off.position.set(.46*width,1.52,0);off.add(hand(1).clone());swivel.add(arm,off)
 const weapon=gearModel(gear).clone();weapon.position.set(-.05,-.47,.36);weapon.rotation.z=.75;weapon.rotation.x=.38;arm.add(weapon)
 const stars=new T.Group();for(let i=0;i<4;i++){const m=new T.Mesh(starGeometry,starMaterial);const a=i*Math.PI/2;m.position.set(Math.cos(a)*.78,2.85+i%2*.16,Math.sin(a)*.78);m.rotation.z=i*.3;stars.add(m)}stars.visible=false;root.add(stars)
 return {root,torso,swivel,arm,off,legs,weapon,stars}
}
