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
  await page.waitForFunction(() => !!window.demo, null, { timeout: 20000 })

  let snap=async(name,t=150)=>{await page.waitForTimeout(t);await page.screenshot({path:'qa/rev-'+name+'.jpg',quality:92})}
  let key=k=>page.keyboard.press(k)
  let log=async()=>console.log(await page.evaluate(()=>{const {vehicles,p,state,renderer}=demo;return [p.drive,p.change?.t,p.id,p.x,p.z,state.fps,state.scale,renderer.info.render.calls,renderer.info.render.triangles,document.querySelector('#interact').textContent]}))
console.log(await page.evaluate(()=>demo.routes.filter(r=>r.cars[0].bus).map(r=>{let t=0;while(t<r.len&&Math.abs(r.at(t)[1]-193)>1)t+=1;return [r.len,t,...r.at(t),r.cars.map(o=>[o.id,o.z.toFixed(1)])]})).then(JSON.stringify))
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
