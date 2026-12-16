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
await page.evaluate(()=>{
  window.audioStarts=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){if(!this.loop&&this.buffer){let data=this.buffer.getChannelData(0),sum=0;for(let i=0;i<data.length;i+=9)sum+=data[i]**2;audioStarts.push({duration:this.buffer.duration,rms:Math.sqrt(9*sum/data.length),context:this.context.state,at:demo.state.time})}return start.apply(this,args)}
 })
 results.before=await page.evaluate(()=>{
   const {p,walkers,encounters}=demo
   for(let o of walkers.filter(o=>o.voice))encounters({...p,x:o.x,z:o.z-1},walkers,3)
   return [walkers.filter(o=>o.voice).map(o=>[o.voice,o.spoken||0]),audioStarts.length]
 })
 await page.locator('#sound').click()
 await page.waitForTimeout(1150)
 results.audio=await page.evaluate(()=>{
   const {p,state,walkers,encounters}=demo
   let a={}
   for(let o of walkers.filter(o=>o.voice)){
     const move=(d,t,drive=false,indoors=false)=>{encounters({...p,x:o.x,z:o.z-d,drive,indoors},walkers,t);return o.spoken||0}
     a[o.voice]={outside:move(5,1),first:move(1,2),still:move(2,6),backTooSoon:[move(9,7),move(2,8)],after: [move(10,9),move(1,60)],longStay:move(1.1,125),drive:[move(10,130),move(2,140,true)],indoors:move(2,145,false,true)}
   }
   return {voices:a,starts:[...audioStarts]}
 })
 await page.locator('#sound').click()
 results.muted=await page.evaluate(()=>{
   const {p,state,walkers,encounters}=demo
   for(let o of walkers.filter(o=>o.voice)){encounters({...p,x:o.x,z:o.z-10},walkers,160);encounters({...p,x:o.x,z:o.z-2},walkers,170)}
   return [walkers.filter(o=>o.voice).map(o=>[o.voice,o.spoken||0]),audioStarts.length]
 })
 await page.keyboard.press('3')
 await page.keyboard.press('r')
 await page.waitForFunction(()=>demo.state.rain>.4,null,{timeout:8000})
 await page.keyboard.press('l')
 await page.keyboard.press('t')
 results.weather=await page.evaluate(()=>[demo.state.sky,demo.state.rain,demo.state.hour,demo.state.mode])
 await page.keyboard.press('Escape')
 await page.keyboard.press('r')
 await page.keyboard.press('7')
 results.return=await page.evaluate(()=>[demo.state.sky,demo.state.mode,demo.p.x,demo.p.z,audioStarts.length])
 await page.keyboard.down('w')
 await page.waitForTimeout(610)
 await page.keyboard.up('w')
 results.approach=await page.evaluate(()=>[demo.p.x,demo.p.z,audioStarts.length])
 await page.screenshot({path:'qa/v3-logica-parada.jpg',quality:84})
 results.people=await page.evaluate(()=>{
  const {p,walkers,locomotion,moveTraffic,advanceCar,vehicles,bodyGap,overlap,routes}=demo
  const row=walkers.filter(o=>!o.p&&o.x> -401&&o.x< -390&&o.z>10&&o.z<11.7)
  const move=(x,z,steps,sprint=false)=>{
    demo.pose(x,1.71,z,x,1.65,z+5)
    let min=Infinity
    const push=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
    if(sprint)push('keydown','ShiftLeft')
    push('keydown','KeyW')
    for(let i=0;i<steps;i++){
      locomotion(1/60)
      for(let o of row)min=Math.min(min,Math.hypot(o.x-p.x,o.z-p.z))
    }
    push('keyup','KeyW')
    if(sprint)push('keyup','ShiftLeft')
    return {x,z,X:p.x,Z:p.z,min,sprint}
  }
  const entrance=move(-402,5.74,185)
  const wait=row.map(o=>move(o.x,9.2,115))
  const spaces=row.slice(1).map((o,i)=>move((o.x+row[i].x)/2,9.2,85,true))
  const face=move(-4.16,171.45,150)
  const ref=walkers.find(o=>o.p)
  routes.length=0;vehicles.length=0;walkers.length=0
  demo.pose(0,1.71,25,0,1.6,30)
  const incoming={...ref,x:0,z:31,p:[0,31,0,18],len:13,v:1.45,t:0,ready:true,offset:0,a:Math.PI}
  walkers.push(incoming)
  let min=Infinity,side=0
  for(let i=0;i<470;i++){moveTraffic(1/60,1,p);min=Math.min(min,Math.hypot(incoming.x-p.x,incoming.z-p.z));side=Math.max(side,Math.abs(incoming.x))}
  const car={x:0,z:25,a:0,id:0,parked:true,driven:true,spin:0,speed:0}
  Object.assign(p,car,{drive:true,car})
  vehicles.push(car)
  walkers.length=0
  const npc={x:0,z:30,id:1,home:[0,30,0],a:0}
  walkers.push(npc)
  let minFoot=Infinity,fall=0
  for(let i=0;i<310;i++){
    if(i<36)advanceCar(p,7,0,1/60)
    moveTraffic(1/60,1,p)
    minFoot=Math.min(minFoot,bodyGap(p,npc.x,npc.z))
    fall=Math.max(fall,npc.fall||0)
  }
  const impact={speed:p.speed,inner:car.speed,minFoot,fall,final:npc.fall,walk:npc.walk}
  walkers.length=0
  const other={x:0,z:37,a:Math.PI/2,id:4,parked:true,speed:0}
  vehicles.push(other)
  let max=-Infinity
  for(let i=0;i<100;i++){advanceCar(p,14,0,1/60);max=Math.max(max,overlap(p,other))}
  const at=p.z,speed=p.speed
  for(let i=0;i<60;i++)advanceCar(p,-4,0,1/60)
  return {row:row.length,entrance,wait,spaces,face,incoming:{min,side,finish:[incoming.x,incoming.z]},impact,other:{max,speed,retreat:at-p.z}}
 })
}finally{
 fs.writeFileSync('qa/v3-logica-encuentros.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
