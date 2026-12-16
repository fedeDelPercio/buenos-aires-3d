import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/v3-ui-retest-',html='Buenos Aires.html'
const out={bytes:fs.statSync(html).size,modified:fs.statSync(html).mtime,errors:[],states:[]}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1152,height:648},hasTouch:true,offline:true})
 const key=k=>page.keyboard.press(k),wait=n=>page.waitForTimeout(n)
 const shot=async (n,t=250)=>{
  await wait(t)
  const st=await page.evaluate(()=>{
   const {p,walkers}=demo
   return {x:p.x,z:p.z,a:p.a,drive:p.drive,passengerDistance:Math.min(...walkers.filter(o=>o.voice).map(o=>Math.hypot(o.x-p.x,o.z-p.z))),text:document.body.innerText.slice(0,320)}
  })
  out.states.push({n,...st});console.log(n,st.x,st.z,st.passengerDistance)
  await page.screenshot({path:prefix+n+'.jpg',quality:92})
 }
 page.on('pageerror',e=>out.errors.push(e.message))
 page.on('console',e=>{if(['error','warning'].includes(e.type()))out.errors.push(e.text().slice(-600))})
 await page.goto(pathToFileURL(html).href+'?qa');await page.waitForFunction(()=>!!window.demo?.state?.running)
 await key('7');await shot('H4-anden')
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>demo.p.z>174.95,null,{timeout:8500})}finally{await page.keyboard.up('w')}
 await shot('H4-pasajero')
 await key('x')
 for(let [n,args] of Object.entries({perfil:[-61,1.7,10,-65.5,10,28,15],interior:[-66,1.7,10,-67.2,12,28,15],opuesto:[-62,1.7,44,-67,12,28,15]})){
  await page.evaluate(a=>demo.pose(...a),args);await shot('H3-'+n,430)
 }
 await key('x');await key('5');await wait(280);await key('e');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change)
 await key('c');await shot('U2-cabina',710);await key('r');await wait(1450)
 await page.setViewportSize({width:390,height:844});await shot('U2-movil',550)
 await page.locator('#interact').tap();await page.waitForFunction(()=>!demo.p.drive&&!demo.p.change);await shot('U2-salida')
}catch(e){out.errors.push(e.stack);process.exitCode=1}finally{fs.writeFileSync(prefix+'result.json',JSON.stringify(out,null,2));console.log(out.errors);await browser.close()}
