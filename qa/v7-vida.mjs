import assert from 'node:assert/strict'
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
    if(m.type()==="error")console.log(m.text().slice(0, 750))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 52000 })

  let snap=async(name,t=150)=>{await page.waitForTimeout(t);await page.screenshot({path:'qa/rev-'+name+'.jpg',quality:92})}
  let key=k=>page.keyboard.press(k)
  let log=async()=>console.log(await page.evaluate(()=>{const {vehicles,p,state,renderer}=demo;return [p.drive,p.change?.t,p.id,p.x,p.z,state.fps,state.scale,renderer.info.render.calls,renderer.info.render.triangles,document.querySelector('#interact').textContent]}))

 const report={errors}
 await page.evaluate(()=>{
   const start=AudioBufferSourceNode.prototype.start
   window.historyAudio=[]
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.context instanceof AudioContext && this.buffer?.duration>=2){
     const info={s:this.buffer.duration,at:demo.state.time,loop:this.loop,offset:args[1]||0}
     historyAudio.push(info)
     this.addEventListener('ended',()=>info.ended=demo.state.time)
    }
    return start.apply(this,args)
   }
   window.site=id=>demo.festival.sites.concat(demo.festival.film).find(s=>s.key===id)
 })
 const wait=(fn,arg,timeout=21000)=>page.waitForFunction(fn,arg,{timeout})
 async function visit(id){
   await key('j')
   await page.locator('[data-scene="'+id+'"]').click({timeout:4700})
   await page.waitForTimeout(215)
 }
 const measure=async(id,sec)=>page.evaluate(async ([id,sec])=>{
   const f=demo.festival, m=f.mobile[id],s=site(id)
   const frames=[], t0=demo.state.time
   do {
     await new Promise(requestAnimationFrame)
     if(m){
       const root=m.root, shell=root.children[0]
       frames.push({x:root.position.x,z:root.position.z,y:shell.position.y, visible:root.visible, flash:shell.children.filter(o=>o.isGroup&&o.visible).map(o=>o.id).join(','),priority:m.car.priority,clock:m.car.trackTime})
     }else{
       const a=s.actors[0]
       frames.push({x:a.x,z:a.z,obstacles:s.obstacles.length,visible:s.root.visible,hand:a.left?.[1],balls:a.node.children.map(o=>o.position.y),done:[...s.done]})
     }
   }while (demo.state.time<t0+sec)
   const spread=map=>Math.max(...frames.map(map))-Math.min(...frames.map(map))
   return {frames:frames.length,last:frames.at(-1),first:frames.at(0),drawn:frames.every(v=>v.visible),motion:Math.hypot(spread(o=>o.x),spread(o=>o.z)),vibration:spread(o=>o.y),hands:spread(o=>o.hand),flashes:new Set(frames.map(v=>v.flash)).size,
           juggling:m?null:frames[0].balls.filter((_,i)=>spread(o=>o.balls[i])>.53).length}
 },[id,sec])
 for (const [id,secs] of [['perros',.92],['malabares',1.44],['same',1.46],['fiat',1.7],['pelea',10.74],['musico',1.24]]) {
    await visit(id)
    const m=report[id]=await measure(id,secs)
    console.log(id,m.frames,m.motion,m.flashes,m.vibration,m.juggling,m.last.done)
    await snap('v7-vida-'+id,10)
    if(id==='musico'){
      await page.keyboard.down('w')
      await wait(()=>/propina/.test(demo.eventPrompt()))
      await page.keyboard.up('w')
      await key('f')
      await wait(()=>site('musico').done.has('tip'))
    }
 }
 for (let i=0;i<2;i++) {
    await visit('julio')
    await wait(n=>historyAudio.filter(x=>Math.abs(x.s-99.38)<.1).length>=n,i+1,7600)
    await page.waitForTimeout(530)
    await key('1')
    await page.waitForTimeout(460)
 }
 await visit('ayuda')
 await wait(()=>/Ayudar/.test(demo.eventPrompt()))
 await key('f')
 await wait(()=>site('ayuda').finished)
 report.ayuda=await page.evaluate(()=>site('ayuda').meters)
 await visit('ayuda')
 await wait(()=>site('ayuda').finished,null,71000)
 report.solo=await page.evaluate(()=>[site('ayuda').meters,site('ayuda').elapsed,site('ayuda').assist])
 report.sound=await page.evaluate(()=>historyAudio)
 fs.writeFileSync('qa/v7-vida.json',JSON.stringify(report,null,2))
 assert.equal(report.perros.last.obstacles,5)
 assert(report.perros.motion>.5)
 assert.equal(report.malabares.juggling,3)
 assert(report.same.flashes>1 && report.same.motion>2 && report.same.last.priority)
 assert(report.fiat.motion>1 && report.fiat.vibration>.005 && report.fiat.last.clock!=null)
 assert.deepEqual(report.pelea.last.done,['pelea','tarde','bronca'])
 assert(report.ayuda>=3.14 && report.solo[0]>5.62 && !report.solo[2])
 for (let s of [3.2,19.584,25.216])assert(report.sound.some(c=>c.loop&&Math.abs(c.s-s)<.01),'audio '+s)
 console.log('PASA 7 eventos y repetición Julio, ayuda / solo',report.ayuda,report.solo)

  if(errors.length)process.exitCode=1
}finally{await browser.close()}
