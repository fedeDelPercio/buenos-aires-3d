import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const out={modified:fs.statSync('Buenos Aires.html').mtime,states:[],errors:[]}
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},offline:true})
 page.on('pageerror',e=>out.errors.push(e.message))
 page.on('console',e=>{if(['warning','error'].includes(e.type()))out.errors.push(e.text().slice(-400))})
 const key=k=>page.keyboard.press(k)
 const shot=async(n,ms)=>{
  await page.waitForTimeout(ms)
  let state=await page.evaluate(()=>{const {p}=demo;return {line:p.car?.line,speed:p.speed,kmh:3.6*p.speed,vehicle:p.car.speed*3.6,hud:document.querySelector('#speed').textContent}})
  await page.screenshot({path:'qa/v5-ui-H2-'+n+'.jpg',quality:96})
  out.states.push({n,...state});console.log(n,state)
 }
 await page.goto(pathToFileURL('Buenos Aires.html').href+'?qa',{waitUntil:'domcontentloaded',timeout:80000})
 await page.waitForFunction(()=>!!window.demo?.state?.running,null,{timeout:80000})
 await key('8');await page.waitForTimeout(470);await key('e');await page.waitForTimeout(390);await key('e')
 await page.waitForFunction(()=>demo.p.bus)
 await shot('detenido',520)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>demo.p.speed>5.8,null,{timeout:11000})
 await page.keyboard.up('w')
 await shot('avance',150)
 await page.keyboard.down('Space');await page.waitForFunction(()=>Math.abs(demo.p.speed)<.01)
 await page.keyboard.up('Space');await shot('frenado',400)
}catch(e){out.errors.push(e.stack);process.exitCode=1}finally{await browser.close();console.log(out.errors);fs.writeFileSync('qa/v5-ui-H2-result.json',JSON.stringify(out,null,2))}
