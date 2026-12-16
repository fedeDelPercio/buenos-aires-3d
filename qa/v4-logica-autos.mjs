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
results.mesh=await page.evaluate(()=>{
   return [27,28,29].map(id=>{
    const {g,trim,glass,door,panes}=demo.body(id,0xffffff)
    const wheel=demo.rim(true), spec=demo.profile(id)
    let w=0,height=0,front=0,rear=0,mirrors=0,minY=1
    const meshes=[g,trim,glass,...door,...panes]
    for(let mesh of meshes){
      const position=mesh.geo().attributes.position.array
      for(let i=0;i<position.length;i+=3){
        const [x,y,z]=position.subarray(i,i+3)
        if(i>=mesh.mirrorStart&&i<mesh.mirrorEnd)mirrors=Math.max(mirrors,Math.abs(x))
        else w=Math.max(w,Math.abs(x))
        height=Math.max(height,y)
        front=Math.max(front,z)
        rear=Math.min(rear,z)
      }
    }
    for(let i=0;i<wheel.v.length;i+=3){
      w=Math.max(w,demo.stance(id)+wheel.v[i])
      minY=Math.min(minY,spec.tyre+wheel.v[i+1]*spec.tyre/.319)
    }
    const ax=demo.axle({id},true)-demo.axle({id},false)
    return {id,name:spec.name,mm:[front-rear,2*w,height-minY,ax,mirrors*2].map(m=>Math.round(m*1000)),
      traffic:demo.vehicles.filter(o=>o.id===id&&!o.parked).length,
      parked:demo.vehicles.filter(o=>o.id===id&&o.parked).map(o=>[o.x,o.z]),
    }
   })
  })

results.motion=[]
for(const {id,parked:[[x,z]]} of results.mesh){
 let r={id,x,z};results.motion.push(r)
 r.foot=await page.evaluate(([x,z])=>{
  demo.pose(x-2.30,1.71,z,x,.91,z,15,0)
  const {p,nearest,locomotion}=demo
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
  for(let i=0;i<9;i++)locomotion(1/60)
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
  return [p.drive,p.x,p.z,nearest(p)?.id]
 },[x,z])
 await page.keyboard.press('e')
 const transition=async()=>page.evaluate(()=>{
   const {p,locomotion}=demo
   for(let i=0;i<360&&p.change;i++)locomotion(1/60)
   return {drive:p.drive,x:p.x,z:p.z,id:p.id,speed:p.speed,spin:p.spin}
 })
 const camera=()=>page.evaluate(async()=>{
  await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))
  const {state,camera,renderer}=demo
  return {y:camera.position.y,rain:state.rain,sky:state.sky,gl:renderer.getContext().getError()}
 })
 r.enter=await transition()
 r.external=await camera()
 await page.keyboard.press('r')
 await page.waitForFunction(()=>demo.state.rain>.45,null,{timeout:18000})
 await page.keyboard.press('c')
 r.cabin=await camera()
 r.move=await page.evaluate(()=>{
  const {p,locomotion,profile}=demo
  const run=(code,n)=>{
   window.dispatchEvent(new KeyboardEvent('keydown',{code}))
   for(let i=0;i<n;i++)locomotion(1/60)
   window.dispatchEvent(new KeyboardEvent('keyup',{code}))
   return {x:p.x,z:p.z,speed:p.speed,spin:p.spin}
  }
  const x=p.x,z=p.z,s=p.spin
  const a=run('KeyW',48),b=run('Space',60)
  return {a,b,advance:Math.hypot(a.x-x,a.z-z),dist:Math.hypot(b.x-x,b.z-z),turns:(b.spin-s)/(2*Math.PI),wheelDist:(b.spin-s)*profile(p.id).tyre}
 })
 await page.keyboard.press('r')
 await page.waitForFunction(()=>demo.state.rain<.25,null,{timeout:18000})
 await page.keyboard.press('c')
 r.clear=await camera()
 await page.keyboard.press('e')
 r.exit=await transition()
 fs.writeFileSync('qa/v4-logica-autos.json',JSON.stringify(results,null,2))
}
results.legacy=await page.evaluate(()=>{
 const {vehicles,body}=demo
 const original=[]
 for(let id=0;id<=14;id++){
  const {g,trim,glass,door,panes}=body(id,0xffffff)
  const meshes=[g,trim,glass,...door,...panes]
  const vertices=meshes.map(m=>m.geo().attributes.position.array)
  original.push({id,vehicles:vehicles.filter(o=>o.id===id&&!o.bus).length,finite:vertices.every(v=>v.every(Number.isFinite)),count:vertices.reduce((a,b)=>a+b.length/3,0)})
 }
 const buses=vehicles.filter(o=>o.bus)
 return {original,buses:buses.length,busIds:[...new Set(buses.map(o=>o.id))]}
})
}finally{
 fs.writeFileSync('qa/v4-logica-autos.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
