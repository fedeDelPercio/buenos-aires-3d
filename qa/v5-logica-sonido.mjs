import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader']})
const results={errors:[]}
try{
 results.browser=browser.version()
 const page=await browser.newPage({viewport:{width:680,height:408}})
 page.setDefaultTimeout(125000)
 await page.context().setOffline(true)
 page.on('pageerror',e=>results.errors.push(String(e)))
 page.on('console',e=>{if(e.type()==='error')results.errors.push(e.text().slice(0,240))})
 page.on('console',e=>{if(e.type()==='warning'&&/webgl|shader/i.test(e.text()))(results.warnings??=[]).push(e.text().slice(0,280))})
 await page.goto(pathToFileURL(resolve('Buenos Aires.html')).href+'?qa',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>!!window.demo)
await page.evaluate(()=>{
 window.audioLog=[]
 const proto=AudioBufferSourceNode.prototype
 const start=proto.start,stop=proto.stop
 proto.start=function(...args){
  if(!this.loop&&this.buffer&&this.buffer.duration>1){
   const e={duration:this.buffer.duration,t:this.context.currentTime}
   this.testEntry=e;audioLog.push(e)
   this.addEventListener('ended',()=>e.end=this.context.currentTime)
  }
  return start.apply(this,args)
 }
 proto.stop=function(...args){if(this.testEntry)this.testEntry.stop=this.context.currentTime;return stop.apply(this,args)}
})
const state=async tag=>{results[tag]=await page.evaluate(()=>({...demo.soundState(),rain:demo.state.rain,target:demo.state.sky}));fs.writeFileSync('qa/v5-logica-sonido.json',JSON.stringify(results,null,2))}
const sound=()=>page.locator('#sound').click()
await state('initial')
await sound();await state('dry')
await sound();await state('dryMute')
await sound();await state('dryAgain')
await page.keyboard.press('r')
await page.waitForFunction(()=>demo.state.rain>.5&&demo.soundState().rainGain>.025)
await state('wet')
await sound();await state('wetMute')
await sound()
await page.waitForFunction(()=>demo.soundState().rainGain>.02)
await state('wetAgain')
await page.keyboard.press('r')
await page.waitForFunction(()=>demo.state.rain<.014&&!demo.soundState().rainPlaying)
await state('cleared')
await sound();await sound()
await state('clearAgain')
results.voices=await page.evaluate(()=>{
 const {walkers,encounters,p}=demo
 const actors=walkers.filter(o=>o.voice)
 function test(o,d,t){
  encounters({...p,x:o.x,z:o.z-d},walkers,t)
  return [o.voice,t,d,o.spoken||0,audioLog.length]
 }
 const [a,b]=actors
 let tests=[]
 for(const o of actors){
  let t=o===a?100:300
  tests.push(test(o,1,t),test(o,1,t+48),test(o,10,t+49),test(o,1,t+52),test(o,10,t+53),test(o,1,t+70),test(o,1,t+133))
 }
 tests.push(test(a,1,500),test(b,1,550),test(a,1,600))
 return {tests,events:audioLog}
})
await page.waitForTimeout(350)
results.ends=await page.evaluate(()=>audioLog)
}finally{
 fs.writeFileSync('qa/v5-logica-sonido.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
