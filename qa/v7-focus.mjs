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
  await page.waitForFunction(() => !!window.demo, null, { timeout: 40000 })

  let snap=async(name,t=150)=>{await page.waitForTimeout(t);await page.screenshot({path:'qa/rev-'+name+'.jpg',quality:92})}
  let key=k=>page.keyboard.press(k)
  let log=async()=>console.log(await page.evaluate(()=>{const {vehicles,p,state,renderer}=demo;return [p.drive,p.change?.t,p.id,p.x,p.z,state.fps,state.scale,renderer.info.render.calls,renderer.info.render.triangles,document.querySelector('#interact').textContent]}))

 const tag=process.argv[2]||'ford'
 await page.evaluate(()=>{
  const car=demo.vehicles.find(o=>o.parked&&!o.bus)
  Object.assign(car,{id:5,x:0,z:-37,a:0,occupied:true,driver:6})
  window.coche=car
  const other=demo.vehicles.find(o=>o.parked&&!o.bus&&o!==car)
  Object.assign(other,{id:1,x:2.94,z:-33.78,a:0})
  window.other=other
  for(const w of demo.walkers){if(!w.staged&&Math.abs(w.z+37)<6)w.invisible=true}
 })
 for(let [name,x,z,Y,Z,h] of [['focus-alerta',1.82,-33.71,1,-36,15],['focus-angulo',-2.85,-32.88,.94,-36.6,15],['focus-frente',0,-32.3,.84,-35.95,11],['focus-lado',-4.63,-35.39,.89,-37,14],['focus-noche',-2.67,-33.37,.92,-36,21],['pellegrini',61,10,2,2,20.93]]){
  await page.evaluate(([name,x,z,Y,Z,h])=>{
   if(!name.includes('alerta'))other.x=45
   demo.pose(x,1.71,z,name==='pellegrini'?52:0,Y,Z,h)
  },[name,x,z,Y,Z,h])
  await snap('v7'+tag+'-'+name,440)
  if(name.includes('alerta'))console.log(await page.evaluate(()=>[demo.nearest(demo.p)?.id,document.querySelector('#interact').textContent]))
 }

  if(errors.length)process.exitCode=1
}finally{await browser.close()}
