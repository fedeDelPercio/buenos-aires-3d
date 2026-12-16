import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/rev-ui-touch'+(process.argv[2]||'')+'-'
const report=prefix+'result.json', log=[]
const rec=entry=>{log.push(entry);fs.writeFileSync(report,JSON.stringify(log,null,1));console.log(JSON.stringify(entry).slice(0,270))}
const url=pathToFileURL('Buenos Aires.html').href+'?qa'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
page.setDefaultTimeout(15500)
page.on('pageerror',e=>rec({error:e.message}))
page.on('console',e=>{if((e.type()==='warning'||e.type()==='error')&&log.length<65)rec({console:e.text().slice(-360)})})
const wait=t=>page.waitForTimeout(t),tap=async(k,d=180)=>{await page.locator(k).tap();await wait(d)}
const shot=async(n)=>{
const o=await page.evaluate(()=>{const {p,vehicles,walkers,state}=demo
return {x:p.x,z:p.z,y:p.y,angle:p.a,speed:p.speed,drive:p.drive,id:p.id,spin:p.spin,steer:p.steer,change:p.change?.t,
driven:vehicles.filter(c=>c.driven).length,busy:vehicles.filter(c=>c.busy).length,door:vehicles.filter(c=>c.door).length,visible:[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).map(b=>b.id),
action:document.querySelector('#interact')?.textContent,notice:document.querySelector('#notice')?.textContent}})
rec({n,...o});await page.screenshot({path:prefix+n+'.jpg',quality:91})
}
await page.goto(url);await page.waitForFunction(()=>!!window.demo?.state?.running)
await tap('#radar');await tap('[data-to="4"]');await shot('car')
await tap('#interact',690);await shot('enter');await tap('#radar');await tap('[data-to="0"]');await shot('release')
await tap('#radar');await tap('[data-to="4"]');await tap('#interact');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change);await wait(350);await shot('drive')
await page.keyboard.press('c');await wait(250);await shot('dash')
await tap('#interact',1900);await shot('exit')
}catch(e){rec({exception:e.stack});process.exitCode=1}finally{await browser.close()}
