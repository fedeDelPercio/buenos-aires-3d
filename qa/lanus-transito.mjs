import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const folder = 'backups/lanus-transito'
const server = await createServer({ server: { host: '127.0.0.1', port: 5410, strictPort: true, hmr: false, watch: null } })
const errors = []
let browser
try {
  await mkdir(folder,{recursive:true})
  await server.listen()
  browser = await chromium.launch({ channel:'chrome', headless:true,
    args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({viewport:{width:1040,height:585}})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message,e.stack?.slice(0,220))})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,340))})
  await page.goto(server.resolvedUrls.local[0]+'?qa&liviano',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.demo&&!document.querySelector('#loading'),null,{timeout:170000})
  const info=await page.evaluate(async()=>{
    const {sueloLibre}=await import('/src/city.js')
    const {routes,vehicles,walkers}=demo
    const loop=routes.find(r=>r.name==='Dársenas de Lanús')
    const east=routes.filter(r=>r.name&&r.name!=='Dársenas de Lanús')
    const blocked=[]
    for(let t=0;t<loop.len;t+=1){
      const [x,z,a]=loop.at(t)
      const occupied=[[0,0],[0,5.2],[0,-5.2],[1.05,4.7],[-1.05,4.7],[1.05,-4.7],[-1.05,-4.7]].some(([w,l])=>!sueloLibre(x+w*Math.cos(a)+l*Math.sin(a),z-w*Math.sin(a)+l*Math.cos(a),0.19))
      if(occupied)blocked.push(t)
    }
    const odometers=Object.fromEntries(loop.cars.map(o=>[o.line,o.t]))
    const parkedEast=vehicles.filter(v=>v.parked&&v.x>35&&v.z>4500&&v.z<4920)
    const trapitos=walkers.filter(w=>w.trapito)
    for(let i=0;i<520;i++)demo.moveTraffic(.04, i*.04, {x:0,z:0,drive:false,ride:null})
    const moved=loop.cars.filter(o=>Math.abs(o.t-odometers[o.line])>5).map(o=>o.line)
    return { lines:loop.cars.map(o=>o.line).sort(), blocked, len:loop.len, east:east.map(r=>[r.name,r.cars.length,r.len]), parkedEast:parkedEast.length, trapitos:trapitos.map(o=>[o.x,o.z]), moved }
  })
  console.log(JSON.stringify(info))
  assert.deepEqual(info.lines,['33','37','45','51','79'])
  assert.deepEqual(info.blocked,[])
  assert(info.east.length>=4)
  assert(info.trapitos.length>=3)
  assert(info.parkedEast>=2)
  assert(info.moved.length===5)
  const busData=await page.evaluate(async()=>{
    const {mount}=await import('/src/autos.js')
    const {doors,busAtDoor}=await import('/src/viaje.js')
    const r=demo.routes.find(o=>o.name==='Dársenas de Lanús')
    const t=r.stations[0],o=r.cars.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b)
    ;[o.x,o.z,o.a]=r.at(t)
    Object.assign(o,{t,speed:0,hold:15,open:1})
    const [x,z]=mount(o,-2,doors[0])
    demo.pose(x,1.72,z,o.x,1.8,o.z,15,0)
    return {model:o.id,line:o.line,door:busAtDoor(demo.p)?.line}
  })
  assert.equal(busData.door,busData.line)
  await page.screenshot({path:folder+'/ascenso.jpg',quality:92})
  await page.keyboard.press('e')
  await page.waitForFunction(()=>demo.p.transit?.o?.bus,null,{timeout:4500})
  await page.keyboard.press('e')
  await page.waitForFunction(()=>demo.p.drive&&demo.p.bus,null,{timeout:5000})
  assert.equal(await page.evaluate(()=>demo.p.car?.line),busData.line)
  await page.screenshot({path:folder+'/manejar.jpg',quality:91})
  await page.evaluate(()=>demo.pose(149,1.72,4687,116,2.0,4725,16,0))
  await page.screenshot({path:folder+'/peatonal.jpg',quality:93})
  await page.evaluate(()=>demo.pose(128,1.72,4733,116,1.32,4725,16,0))
  await page.waitForFunction(()=>demo.routes.find(r=>r.name==='Anatole France')?.cars.some(
    o=>o.speed>0.7&&Math.hypot(o.x-116.4,o.z-4725.1)<8),null,{timeout:23000})
  await page.screenshot({path:folder+'/cruce-autos.jpg',quality:93})
  console.log('Ascenso y conducción línea',busData.line,busData.model)
  assert.deepEqual(errors,[])
} finally {
  if(errors.length)console.error(errors.slice(0,7))
  await browser?.close()
  await server.close()
}
