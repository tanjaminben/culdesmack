import { browser,url,shotDir } from './browser'
const b=await browser()
try{const page=await b.newPage({viewport:{width:1280,height:720}});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url+'/?proof');await page.waitForSelector('[data-go="modes"]');await page.waitForTimeout(350)
 await page.screenshot({path:shotDir+'/title.png'});await page.locator('[data-go="modes"]').click();await page.screenshot({path:shotDir+'/events.png'})
 for(const mode of ['hot','launch','yard','cage']){await page.locator('[data-go="mode-'+mode+'"]').click();if(mode==='hot')await page.screenshot({path:shotDir+'/lineup.png'});await page.locator('[data-go="start"]').click();await page.waitForTimeout(1050);await page.screenshot({path:shotDir+'/'+mode+'.png'});await page.keyboard.press('Escape');await page.getByRole('button',{name:'Return to title'}).click();await page.locator('[data-go="modes"]').click()}
 console.log(JSON.stringify({errors}));if(errors.length)process.exitCode=1
}finally{await b.close()}
