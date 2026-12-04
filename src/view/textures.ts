import * as T from 'three'
import { generator } from '../sim/types'
export const SIGNS=['KEEP OFF GRASS','EXTREME BATTING','WATCH YOUR SWING','APPROVED BEIGE ONLY','NO UNSCHEDULED FUN','RESIDENTS ONLY','QUIET AFTER CURFEW','CATCHES UNDER REVIEW']
const cache=new Map<string,T.CanvasTexture>()
export function texture(id:string):T.CanvasTexture{
 const hit=cache.get(id);if(hit)return hit
 const n=['vinyl','pool','shadow','crater','turf'].includes(id)?256:512,c=document.createElement('canvas');c.width=c.height=n
 const g=c.getContext('2d')!,r=generator(1996+id.length*41)
 const fill=(color:string)=>{g.fillStyle=color;g.fillRect(0,0,n,n)}
 const line=(x:number,y:number,xx:number,yy:number,color:string,width:number)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke()}
 if(id==='lawn'){fill('#4cb944');for(let i=0;i<4;i++){g.fillStyle='#3e9e37';g.fillRect(0,i*128,n,64)}
   for(let i=0;i<10500;i++){const x=r()*n,y=r()*n;line(x,y,x+1,y-2,r()>.48?'#225b2828':'#e0fd8c2b',1)}}
 // Lawn inside a play boundary: the same stripe layout as 'lawn' at under half the contrast, so it tiles against it.
 if(id==='turf'){fill('#49b241');for(let i=0;i<4;i++){g.fillStyle='#43a73b';g.fillRect(0,i*n/4,n,n/8)}
   for(let i=0;i<2600;i++){const x=r()*n,y=r()*n;line(x,y,x+1,y-2,r()>.48?'#225b281c':'#e0fd8c1c',1)}}
 if(id==='street'){fill('#5f6267');for(let i=0;i<23000;i++){g.fillStyle=r()>.46?'#f3ebda14':'#18242d1a';g.fillRect(r()*n,r()*n,1+r()*1.8,1+r()*1.3)}}
 if(id==='asphalt'){fill('#4a4f57');for(let i=0;i<18000;i++){g.fillStyle=r()>.5?'#e5ddca20':'#1a253a33';g.fillRect(r()*n,r()*n,r()*2.4,1.6)}
   g.save();g.translate(108,170);g.rotate(-.23);g.strokeStyle='#ddcfa9';g.lineWidth=2;g.font='bold 14px sans-serif'
   for(let i=0;i<6;i++){const x=i%2*28,y=Math.floor(i/2)*29;g.strokeRect(x,y,27,28);g.fillStyle=['#f8d4a9','#9ed6c5','#e9b3a7'][i%3];g.fillText(String(i+1),x+8,y+19)}g.restore()}
 if(id==='streetname'){fill('#28614e');g.strokeStyle='#e9ebcf';g.lineWidth=8;g.strokeRect(11,17,n-22,n-34);g.fillStyle='#f4f3db';g.textAlign='center';g.translate(n/2,n*.65);g.scale(.91,1.85);g.font='bold 93px sans-serif';g.fillText('MAPLE CT',0,0,n-47)}
 if(id==='cedar'){fill('#c28550');for(let i=0;i<12;i++){const x=i*n/12;line(x,0,x,n,'#735338',3);line(x+3,0,x+3,n,'#efbf82',2);for(let j=0;j<12;j++){const k=x+5+r()*32;line(k,r()*n,k+r()*3-1,r()*n,'#86592c45',.8)}for(const y of [55,430]){g.fillStyle='#654f40';g.fillRect(x+17,y,3,3)}}}
 if(id==='vinyl'){fill('#f2efe9');for(let y=0;y<n;y+=24){line(0,y,n,y,'#9aacae',4);line(0,y+4,n,y+4,'#ffffff',2)}}
 if(id==='foil'){fill('#cbd8e3');for(let i=0;i<840;i++){const x=r()*n,y=r()*n,s=4+r()*32;g.fillStyle=['#f9faf4','#9eacbd','#e8f1f5','#b4cad3','#7996ac'][Math.floor(r()*5)];g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y+r()*s);g.lineTo(x-s*.35,y+s*.8);g.fill()}}
 if(id==='pool'){fill('#00b8d2');for(let i=0;i<n;i+=23){line(i,0,i,n,'#b4f2ed',2);line(0,i,n,i,'#adf3fa',2)}for(let i=0;i<55;i++){const x=r()*n,y=r()*n;line(x,y,x+12+r()*16,y-2,'#c4fdfd99',1.5)}}
 if(id==='shadow'||id==='crater'){const grad=g.createRadialGradient(n/2,n/2,1,n/2,n/2,n/2);const dark=id==='shadow'?'14,27,23':'57,39,27';grad.addColorStop(0,'rgba('+dark+',.75)');grad.addColorStop(.64,'rgba('+dark+',.46)');grad.addColorStop(1,'rgba('+dark+',0)');g.fillStyle=grad;g.fillRect(0,0,n,n);if(id==='crater')for(let i=0;i<1000;i++){const a=r()*6.28,d=r()*n*.46;g.fillStyle='#402b2540';g.fillRect(n/2+Math.sin(a)*d,n/2+Math.cos(a)*d,2+r()*4,2)}}
 if(id.startsWith('sign')){fill('#f5e9c4');g.fillStyle='#154d3e';g.fillRect(12,12,n-24,n-24);g.fillStyle='#fbecbd';g.fillRect(19,19,n-38,n-38);g.fillStyle='#174c40';g.textAlign='center';g.font='bold 48px sans-serif';g.fillText('N C S A A',n/2,105);line(55,139,457,139,'#174c40',7);g.font='bold 48px sans-serif';const words=SIGNS[Number(id.slice(4))%8].split(' ');words.forEach((s,i)=>g.fillText(s,n/2,217+i*59));g.font='bold 22px monospace';g.fillText('COMPLIANCE DIVISION',n/2,461)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;cache.set(id,t);return t
}
