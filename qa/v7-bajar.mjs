import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 45000 })

  let snap=async(name,t=150)=>{await page.waitForTimeout(t);await page.screenshot({path:'qa/rev-'+name+'.jpg',quality:92})}
  let key=k=>page.keyboard.press(k)
  let log=async()=>console.log(await page.evaluate(()=>{const {vehicles,p,state,renderer}=demo;return [p.drive,p.change?.t,p.id,p.x,p.z,state.fps,state.scale,renderer.info.render.calls,renderer.info.render.triangles,document.querySelector('#interact').textContent]}))

const wait=fn=>page.waitForFunction(fn,null,{timeout:6500})
const states=[]
await key('5')
await page.waitForTimeout(416)
await page.evaluate(()=>{window.testCar=demo.nearest(demo.p);window.initial=demo.walkers.filter(o=>o.depart!=null);window.orig=testCar.driver})
for(let i=0;i<3;i++){
 await key('e')
 await wait(()=>demo.p.change?.t>.421)
 const boarding=await page.evaluate(()=>({same:demo.p.change.o===testCar,hasDriver:!!demo.p.change.driver,occupied:testCar.occupied}))
 if(!boarding.same||boarding.hasDriver!==(i===0))throw Error('doble ingreso '+JSON.stringify(boarding))
 if(i===0)await snap('v7-baja-conductor',34)
 await wait(()=>demo.p.drive&&!demo.p.change)
 if(i===1){await page.keyboard.down('w');await page.waitForTimeout(1054);await page.keyboard.up('w');await page.keyboard.down('Space');await wait(()=>demo.p.speed===0);await page.keyboard.up('Space')}
 await key('e')
 await wait(()=>demo.p.change?.exit && demo.p.change.t>.604)
 if(i===0) await snap('v7-baja-jugador',36)
 const exit=await page.evaluate(()=>[!!demo.p.change.driver,!!demo.p.change.avatar,testCar.busy])
 await wait(()=>!demo.p.drive&&!demo.p.change)
 await page.waitForTimeout(476)
 await snap('v7-vacio-'+i,20)
 const after=await page.evaluate(()=>{
  const departed=demo.walkers.filter(o=>o.depart!=null&&!initial.includes(o))
  const w=departed[0]
  return {driver:testCar.driver,occupied:testCar.occupied,driven:testCar.driven,departed:departed.length,old:w?.id===orig,distance:w?demo.bodyGap(testCar,w.x,w.z):null,local:demo.eventPrompt()}
 })
 console.log(JSON.stringify({i,boarding,exit,after}));states.push({i,boarding,exit,after})
 if(exit[0]||!exit[1]||after.occupied||after.driven||after.driver!=null||after.departed!==1||!after.old||after.distance<1.15)throw Error('conductor duplicado')
}
fs.writeFileSync('qa/v7-bajar.json',JSON.stringify({errors,states},null,2))
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
