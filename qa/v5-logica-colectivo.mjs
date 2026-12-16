import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader']})
const results={errors:[]}
try{
 results.browser=browser.version()
 const page=await browser.newPage({viewport:{width:680,height:408}})
 page.setDefaultTimeout(75000)
 await page.context().setOffline(true)
 page.on('pageerror',e=>results.errors.push(String(e)))
 page.on('console',e=>{if(e.type()==='error')results.errors.push(e.text().slice(0,240))})
 page.on('console',e=>{if(e.type()==='warning'&&/webgl|shader/i.test(e.text()))(results.warnings??=[]).push(e.text().slice(0,280))})
 await page.goto(pathToFileURL(resolve('Buenos Aires.html')).href+'?qa',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>!!window.demo)
await page.keyboard.press('8')
results.occupancy=await page.evaluate(()=>demo.vehicles.filter(o=>o.bus).map(o=>({line:o.line,n:o.people.length,t:o.t})))
results.journey=await page.evaluate(()=>{
 const {p,vehicles,moveTraffic,locomotion,routes,overlap,state,bodyGap}=demo
 const emit=(code,type)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
 const key=code=>{emit(code,'keydown');emit(code,'keyup')}
 key('KeyE')
 const o=p.transit.o, r=routes.find(r=>r.cars.includes(o))
 let t=0,peak=-20
 const step=(n,keys=[])=>{
  keys.forEach(k=>emit(k,'keydown'))
  for(let i=0;i<n;i++){
   t+=.025;locomotion(.025);moveTraffic(.025,state.cycle+t,p)
   for(const b of vehicles)if(b!==o)peak=Math.max(peak,overlap(o,b))
  }
  keys.forEach(k=>emit(k,'keyup'))
 }
 const snap=()=>({t,drive:p.drive,bus:p.bus,passenger:!!p.transit,aisle:p.transit?.z,x:o.x,z:o.z,v:o.speed,stop:p.transit?.stop,line:o.line,owned:routes.filter(r=>r.cars.includes(o)).length,driven:!!o.driven})
 const board=snap()
 step(235,['KeyW'])
 const walked=snap()
 step(100)
 const run=snap()
 key('KeyB')
 const bell=snap()
 key('KeyE')
 const early=snap()
 step(200)
 const stopped=snap()
 key('KeyE')
 const exit=snap(),clear=bodyGap(o,p.x,p.z)
 step(160)
 return {board,walked,run,bell,early,stopped,exit,clear,after:snap(),peak}
})
results.driver=await page.evaluate(()=>{
 const {p,vehicles,moveTraffic,locomotion,routes,overlap,state,bodyGap}=demo
 const emit=(code,type)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
 const key=code=>{emit(code,'keydown');emit(code,'keyup')}
 key('Digit8');key('KeyE');key('KeyE')
 const o=p.car
 let t=0,peak=-20,drift=0
 const step=(n,keys=[])=>{
  keys.forEach(k=>emit(k,'keydown'))
  for(let i=0;i<n;i++){
   t+=.025;locomotion(.025)
   const x=o.x,z=o.z
   moveTraffic(.025,state.cycle+t,p)
   if(p.drive)drift=Math.max(drift,Math.hypot(o.x-x,o.z-z))
   for(const b of vehicles)if(b!==o)peak=Math.max(peak,overlap(o,b))
  }
  keys.forEach(k=>emit(k,'keyup'))
 }
 const snap=()=>({t,drive:p.drive,bus:p.bus,passenger:!!p.transit,aisle:p.transit?.z,x:o.x,z:o.z,v:o.speed,a:o.a,line:o.line,owned:routes.filter(r=>r.cars.includes(o)).length,driven:!!o.driven})
 const joined=snap()
 step(78,['KeyW']);step(10,['KeyW','KeyD'])
 const turned=snap()
 key('KeyE')
 const early=snap()
 step(45,['Space'])
 const braked=snap()
 key('KeyE')
 const stood=snap()
 step(222,['KeyW'])
 const rear=snap()
 key('KeyE')
 const exited=snap(),clear=bodyGap(o,p.x,p.z)
 key('Digit8');key('KeyE');key('KeyE')
 const next=p.car
 key('Digit1')
 const fast=[p.x,p.z,p.drive,p.bus,!!p.transit,!!p.car,next.parked,next.driven,vehicles.filter(b=>b.driven).length]
 return {joined,turned,early,braked,stood,rear,exited,clear,peak,drift,fast}
})
await page.reload({waitUntil:'domcontentloaded'})
await page.waitForFunction(()=>window.demo!==undefined)
await page.keyboard.press('8')
await page.keyboard.press('e')
results.edge=await page.evaluate(()=>{
 const {p,routes,moveTraffic,state}=demo
 const o=p.transit.o,r=routes.find(r=>r.cars.includes(o))
 let max=0,maxT=0,n=0
 for(let i=0;i<170*20;i++){
  const x=o.x,z=o.z
  moveTraffic(.05,state.cycle+i*.05,p)
  max=Math.max(max,Math.hypot(o.x-x,o.z-z));maxT=Math.max(maxT,o.t)
  if(r.len-o.t<3.1&&o.speed===0&&++n>50)break
 }
 return {route:r.len,t:o.t,gap:r.len-o.t,peakStep:max,still:n,speed:o.speed}
})
await page.waitForTimeout(750)
results.final=await page.evaluate(()=>[demo.p.x,demo.p.z,demo.p.transit.o.x,demo.p.transit.o.z,demo.p.transit.o.speed])
}finally{
 fs.writeFileSync('qa/v5-logica-colectivo.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
