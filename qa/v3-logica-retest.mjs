import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader']})
const results={errors:[]}
try{
 const page=await browser.newPage({viewport:{width:900,height:600}})
 await page.context().setOffline(true)
 page.on('pageerror',e=>results.errors.push(String(e)))
 page.on('console',e=>{if(e.type()==='error')results.errors.push(e.text().slice(0,240))})
 await page.goto(pathToFileURL(resolve('Buenos Aires.html')).href+'?qa',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>!!window.demo)
results.browser=browser.version()
results.h1=await page.evaluate(
    (time) => {
      const { vehicles, p, routes, moveTraffic } = demo
      const car = vehicles.find((b) => b.parked)
      // Player has left a vehicle alongside a stopped bus at the centre of Corrientes.
      Object.assign(car, { x: 30, z: -9, a: 1.5, occupied: false, parked: true })
      const v = vehicles.filter((o) => o.bus),
        total = Array(14).fill(0),
        windows = [],
        stalls = [],
        idle = new Map()
      Object.assign(p, { x: 9, z: -81, drive: false })
      let penetrations=0, max=-Infinity, closest=null, maxIdle=0;
      const flows = Array(14).fill(0)
      for (let i = 0; i < time * 20; i++) {
        const cars = routes.slice(0, 14).map((r) => r.cars.map((o) => o.t))
        moveTraffic(0.05, 4 + 0.05 * i, p)
        for(const o of vehicles){
          if(o===car)continue
          const depth=demo.overlap(o,car)
          if(depth>.001)penetrations++
          if(depth>max){max=depth;closest=[i/20,o.id,o.x,o.z,o.a,o.speed]}
        }
        for (let j = 0; j < 14; j++) {
          const r = routes[j]
          for (let k = 0; k < r.cars.length; k++) {
            const o = r.cars[k],
              old = cars[j][k]
            let prev = r.at(old)
            if (
              j === 10 || j === 11
                ? o.x > 78 && prev[0] <= 78
                : Math.abs(o.z) > 55 && Math.abs(prev[1]) <= 55
            ) {
              total[j]++
              flows[j]++
            }
            const delay = o.speed < 0.1 ? (idle.get(o) || 0) + 1 : 0
            idle.set(o, delay);maxIdle=Math.max(maxIdle,delay/20)
            if (delay === 600 && stalls.length < 22)
              stalls.push([Math.round(i / 20), j, o.id, Math.round(o.x), Math.round(o.z)])
          }
        }
        if ((i + 1) % 1200 === 0) {
          windows.push([
            flows.slice(0, 10).reduce((a, b) => a + b, 0),
            flows[10] + flows[11],
            flows[12],
            flows[13],
          ])
          flows.fill(0)
        }
      }
      return {
        windows,penetrations,max,closest,maxIdle,obstacle:[car.x,car.z,car.a],
        total,
        stalls,
        buses: v.map((o) => [o.x | 0, o.z | 0, o.speed | 0]),
        stops: routes.slice(10, 14).map((r) => r.stops.map((z) => r.at(z).slice(0, 2).map(Math.round))),
      }
    },
    120,
  )
  
await page.reload({waitUntil:'domcontentloaded'})
await page.waitForFunction(()=>!!window.demo)
results.h2=await page.evaluate(()=>{
 const {p,walkers,locomotion,moveTraffic}=demo
 const row=walkers.filter(o=>!o.p&&o.x> -401&&o.x< -390&&o.z>10&&o.z<11.7)
 const push=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
 const check=(x,dt,sprint,z=9.2,duration=1.6)=>{
  demo.pose(x,1.71,z,x,1.65,14.2)
  if(sprint)push('keydown','ShiftLeft')
  push('keydown','KeyW')
  let min=Infinity,first=null
  for(let i=0;i<Math.ceil(duration/dt);i++){
   locomotion(dt)
   moveTraffic(dt,(dt*i)%24,p)
   for(let o of row){
    const d=Math.hypot(o.x-p.x,o.z-p.z)
    min=Math.min(d,min)
    if(d<.5&&!first)first=[i,p.x,p.z,o.x,o.z,d]
   }
  }
  push('keyup','KeyW')
  if(sprint)push('keyup','ShiftLeft')
  return {x,dt,sprint,X:p.x,Z:p.z,min,first}
 }
 let output=[]
 for(let dt of [1/60,1/40,1/75])for(let sprint of [true,false]){
  const tests=row.slice(1).map((o,i)=>check((o.x+row[i].x)/2,dt,sprint))
  output.push({dt,sprint,count:tests.length,maxZ:Math.max(...tests.map(o=>o.Z)),min:Math.min(...tests.map(o=>o.min)),passes:tests.filter(o=>o.Z>11.75)})
 }
 return {row:row.length,checks:output,entrance:check(-402,1/60,false,5.74,3.1)}
})

}finally{
 fs.writeFileSync('qa/v3-logica-retest.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
