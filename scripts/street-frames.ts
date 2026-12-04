// Matched frames of Maple Court from the game camera, on a paused clock so before/after takes show the same instant.
//   npx tsx scripts/street-frames.ts [label] [--small] [--views] [--fps] [--attract]
// --small adds a 960x540 frame, --views adds inspection angles (not game cameras) with two players stood on concrete,
// --fps measures frames over two real seconds, --attract adds the title screen's low street shot.
// If the dev server is not answering, the live source is bundled in memory with esbuild and handed to the page by request
// routing. That starts no server and writes nothing to dist.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { browser, url } from './browser'

const args=process.argv.slice(2),label=args.find(a=>!a.startsWith('--'))??'after',has=(flag:string)=>args.includes('--'+flag)
const out='.local/polish/street';mkdirSync(out,{recursive:true})
const chrome=await browser(),receipt:Record<string,unknown>={}
// Inspection cameras: [name, eye, target]. The game never uses these; they are for checking models up close.
const views:[string,number[],number[]][]=[
  ['top',[0,62,.01],[0,0,0]],['back',[0,13,3],[0,1,-19]],['left',[4,13,-2],[-18,1,-6]],['right',[-4,13,-2],[18,1,-6]],
  ['near-left',[-2,15,2],[-15,1,13]],['near-right',[2,15,2],[15,1,13]],['mouth',[0,9,2],[0,.5,17]],['low',[0,6,30],[0,1,0]],['far',[0,62,58],[0,0,0]]]
const live=await fetch(url).then(r=>r.ok,()=>false)
let serve:(page:Page)=>Promise<unknown>=async()=>{}
if(!live){
  const {build}=await import('esbuild')
  const made=await build({entryPoints:['src/main.ts'],bundle:true,write:false,outdir:'bundle',format:'esm',sourcemap:'inline',logLevel:'error',
    define:{'import.meta.env.MODE':'"development"'},loader:{'.woff':'dataurl','.woff2':'dataurl'}})
  const files=new Map(made.outputFiles.map(f=>[f.path.split(/[\\/]/).pop()!,f.text]))
  const html=readFileSync('index.html','utf8').replace('<script type="module" src="/src/main.ts"></script>','<link rel="stylesheet" href="/main.css"><script type="module" src="/main.js"></script>')
  serve=page=>page.route(url+'/**',route=>{const name=new URL(route.request().url()).pathname.slice(1),body=files.get(name)
    return body===undefined?route.fulfill({contentType:'text/html',body:html}):route.fulfill({contentType:name.endsWith('.css')?'text/css':'text/javascript',body})})
  receipt.source='esbuild bundle of the working tree (dev server not answering at '+url+')'
}
try{
  for(const [w,h] of has('small')?[[1280,720],[960,540]]:[[1280,720]]){
    const page=await chrome.newPage({viewport:{width:w,height:h}}),errors:string[]=[],size=w===1280?'':'-'+w
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addInitScript('globalThis.__name=fn=>fn');await serve(page)
    if(has('fps')&&w===1280){
      await page.goto(url+'/?beta&proof');await page.locator('[data-beta="play"]').click();await page.waitForTimeout(2500)
      receipt.fps=await page.evaluate(()=>new Promise<number>(done=>{let n=0;const end=performance.now()+2000;const tick=()=>{n++;performance.now()<end?requestAnimationFrame(tick):done(n/2)};requestAnimationFrame(tick)}))
      receipt.draw=await page.evaluate(()=>{const i=(globalThis as any).ncsaaBeta.field.renderer.info;return {calls:i.render.calls,triangles:i.render.triangles,geometries:i.memory.geometries,textures:i.memory.textures}})
      receipt.errors=errors;await page.close();continue
    }
    await page.clock.install({time:new Date('2025-01-01T12:00:00Z')})
    await page.clock.pauseAt(new Date('2025-01-01T12:00:05Z'))
    await page.goto(url+'/?beta&proof')
    await page.locator('[data-beta="play"]').click()
    await page.clock.runFor(850);await page.screenshot({path:`${out}/${label}${size}-serve.png`})
    await page.clock.runFor(2600);await page.screenshot({path:`${out}/${label}${size}-rally.png`})
    if(has('views')&&w===1280){
      // Stand two players on a driveway and the sidewalk: their rings and contact shadows must stay visible on concrete.
      await page.evaluate(()=>{const {world:w,field:f}=(globalThis as any).ncsaaBeta;for(const [i,x,z] of [[2,-14.6,-2.9],[3,-12.9,4.4]]){const p=w.players[i];p.x=p.px=x;p.z=p.pz=z}f.render(w,1,0)})
      await page.screenshot({path:`${out}/${label}-markers.png`})
    }
    if(has('views')&&w===1280)for(const [name,eye,at] of views){
      await page.evaluate(([eye,at])=>{const f=(globalThis as any).ncsaaBeta.field;f.camera.position.set(eye[0],eye[1],eye[2]);f.camera.lookAt(at[0],at[1],at[2]);f.camera.updateMatrixWorld();f.renderer.shadowMap.needsUpdate=true;f.renderer.render(f.scene,f.camera)},[eye,at])
      await page.screenshot({path:`${out}/${label}-view-${name}.png`})
    }
    if(has('attract')&&w===1280){
      const title=await chrome.newPage({viewport:{width:w,height:h}});title.on('pageerror',e=>errors.push(e.message))
      await title.addInitScript('globalThis.__name=fn=>fn');await serve(title);await title.goto(url+'/?proof');await title.waitForTimeout(1500)
      await title.screenshot({path:`${out}/${label}-attract.png`});await title.close()
    }
    receipt[w+'x'+h]={errors};await page.close()
  }
  writeFileSync(`${out}/${label}.json`,JSON.stringify(receipt,null,1));console.log(JSON.stringify(receipt))
}finally{await chrome.close()}
