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
    if(m.type()==='error') console.log(m.text().slice(-620))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo || document.querySelector('#loading')?.textContent.startsWith('No se'), null, {timeout:32000}); if(!await page.evaluate(()=>!!window.demo))throw Error('inicio')

  let snap=async(name,t=150)=>{await page.waitForTimeout(t);await page.screenshot({path:'qa/rev-'+name+'.jpg',quality:92})}
  let key=k=>page.keyboard.press(k)
  let log=async()=>console.log(await page.evaluate(()=>{const {vehicles,p,state,renderer}=demo;return [p.drive,p.change?.t,p.id,p.x,p.z,state.fps,state.scale,renderer.info.render.calls,renderer.info.render.triangles,document.querySelector('#interact').textContent]}))

 const tag=process.argv[2]||'v7',only=process.argv.slice(3)
 const go=key=>!only.length||only.includes(key)
 await key('j')
 if(go('menu'))await snap(tag+'-menu',500)
 const all=await page.locator('[data-scene]').evaluateAll(els=>els.map(b=>b.dataset.scene))
 console.log('total',all.length)
 await key('Escape')
 for(const id of all){
  if(!go(id))continue
  await key('j')
  await page.locator('[data-scene="'+id+'"]').click({timeout:5000})
  await page.waitForTimeout(id==='moto'?5400:['limpia','trapito','bondi'].includes(id)?2210:id==='same'||id==='fiat'?1130:820)
  const r=await page.evaluate(id=>{
    const {festival:f,p,state}=demo
    const s=f.sites.concat(f.film).find(v=>v.key===id)
    return [id,s?.active,s?.missing,demo.eventPrompt(),s?.actors.map(w=>[+w.x.toFixed(1),+w.z.toFixed(1)]), f.mobile[id]?.car?.speed,Math.round(state.fps)]
  },id)
  console.log(JSON.stringify(r))
  await snap(tag+'-'+id,10)
 }
 if(go('torre')){
 for(const [i,h,a] of [[0,19+17.2/60,0],[1,14,1.57],[2,22,3.18],[3,19+17.2/60,-1.571]]){
   await page.evaluate(([h,a])=>{demo.go(1);Object.assign(demo.p,{ride:'top',x:.21,z:-.51,y:61.775,a,pitch:-.06});Object.assign(demo.state,{hour:h,auto:false})},[h,a])
   await snap(tag+'-torre'+i,315)
 }}
 if(go('menu')){
 await page.setViewportSize({width:390,height:844});await key('1');await snap(tag+'-movil',390);await key('j');await snap(tag+'-movil-menu',320)
 }
 if(errors.length)console.log('errors',errors.length)

  if(errors.length)process.exitCode=1
}finally{await browser.close()}
