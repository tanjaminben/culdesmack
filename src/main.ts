import './style.css'
import { startPractice } from './practice'
import { startSlice } from './slice'
import { startBeta } from './beta'
import './broadcast.css'
import { Desk } from './desk'
function fault(msg:string){const n=document.getElementById('fault')!;n.hidden=false;n.textContent='Broadcast interrupted. '+msg+' Reload this page to reconnect.'}
addEventListener('error',e=>fault(e.message))
addEventListener('unhandledrejection',e=>fault(String(e.reason)))
try{const q=new URLSearchParams(location.search);if(q.has('practice'))startPractice();else if(q.has('maple'))startSlice();else if(q.has('beta')||import.meta.env.MODE==='exhibition')startBeta();else{const d=new Desk();if(q.has('proof'))Object.assign(window,{ncsaa:d})}}catch(e){fault(e instanceof Error?e.message:String(e))}
