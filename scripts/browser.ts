import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
export const url=process.env.NCSAA_URL??'http://127.0.0.1:5187'
export const shotDir='.local/qa'
mkdirSync(shotDir,{recursive:true})
export function browser(){return chromium.launch({headless:true,channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-gpu','--disable-background-timer-throttling','--autoplay-policy=no-user-gesture-required']})}
