import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/rev-ui-retest'+(process.argv[2]||'')+'-',log=[]
const rec=entry=>{log.push(entry);fs.writeFileSync(prefix+'result.json',JSON.stringify(log,null,1));console.log(JSON.stringify(entry).slice(0,380))}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
page.setDefaultTimeout(16000)
page.on('pageerror',e=>rec({error:e.message}))
page.on('console',e=>{if((e.type()==='warning'||e.type()==='error')&&log.length<35)rec({console:e.text().slice(-360)})})
const wait=t=>page.waitForTimeout(t),tap=async(k,d=200)=>{await page.locator(k).tap();await wait(d)}
const shot=async(n)=>{
const o=await page.evaluate(()=>{const {p,vehicles,walkers,state}=demo,nearest=demo.nearest(p)
return {x:p.x,z:p.z,drive:p.drive,carId:p.id,selector:nearest?.id,selectedLastCar:!!nearest&&nearest===window.qaCar,
cams:document.querySelector('#cam').offsetWidth,action:document.querySelector('#interact').textContent,
candidates:vehicles.filter(c=>!c.driven&&!c.bus&&c.speed<1.65&&demo.bodyGap(c,p.x,p.z)<1.96).map(c=>({id:c.id,gap:demo.bodyGap(c,p.x,p.z),last:c===window.qaCar}))}})
rec({n,...o});await page.screenshot({path:prefix+n+'.jpg',quality:91})
}
await page.addInitScript(()=>{
const fn=CanvasRenderingContext2D.prototype.fillText
CanvasRenderingContext2D.prototype.fillText=function(...args){
if(args[1]===512&&args[2]===169&&this.canvas.width===1024)window.qaGauge=Number(args[0])
return fn.apply(this,args)
}
})
await page.goto(pathToFileURL('Buenos Aires.html').href+'?qa');await page.waitForFunction(()=>!!window.demo?.state?.running)
await tap('#radar');await tap('[data-to="4"]');await tap('#interact');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change);await wait(250)
await page.evaluate(()=>{window.qaCar=demo.p.car})
await shot('H1-third');await tap('#cam');await shot('H1-first');await wait(1100);await shot('H1-settled');await tap('#cam');await shot('H1-back')
if(process.argv[3]==='mobile'){await tap('#cam',650);await shot('H1-repeat')}else{
await tap('#interact');await page.waitForFunction(()=>!demo.p.drive&&!demo.p.change);await wait(300);await shot('H2-exit')
await page.evaluate(()=>{
 const {p,vehicles}=demo
 if(!vehicles.some(c=>c!==qaCar&&!c.driven&&!c.bus&&c.speed<1.65&&demo.bodyGap(c,p.x,p.z)<.83)){
  // A second car waiting just behind the player, for this isolated test only.
  let c={...qaCar,id:8,x:p.x-1.41,z:p.z,parked:true,speed:0,occupied:true}
  if(!vehicles.some(v=>demo.overlap(v,c)>0)){vehicles.push(c);window.tempCar=c}
 }
})
await wait(190);await shot('H2-between')
await page.evaluate(()=>{if(window.tempCar)demo.vehicles.splice(demo.vehicles.indexOf(tempCar),1)})
await page.setViewportSize({width:1152,height:648})
await page.keyboard.press('e');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change)
rec({sameCar:await page.evaluate(()=>demo.p.car===qaCar)})
await page.keyboard.press('c');await wait(300);await shot('H3-mirror')
await page.evaluate(()=>{
 window.samples=[]
 const sample=()=>{
  if(!window.qaDone)requestAnimationFrame(sample)
  let gui=Number(document.querySelector('#speed strong')?.textContent)
  samples.push({t:demo.state.time,hud:gui,gauge:window.qaGauge,actual:Math.round(Math.abs(demo.p.speed)*3.6)})
 }
 requestAnimationFrame(sample)
})
await page.keyboard.down('w');await wait(1620);await page.keyboard.up('w');await wait(330);await shot('H3-coast');await wait(500)
await page.keyboard.down('Space');await wait(850);await page.keyboard.up('Space');await shot('H3-stop')
const smp=await page.evaluate(()=>{window.qaDone=true;return samples})
rec({frames:smp.length,peak:Math.max(...smp.map(s=>s.actual)),mismatch:smp.filter(s=>s.hud!==s.gauge||s.gauge!==s.actual).length,samples:smp})
}
}catch(e){rec({exception:e.stack});process.exitCode=1}finally{await browser.close()}
