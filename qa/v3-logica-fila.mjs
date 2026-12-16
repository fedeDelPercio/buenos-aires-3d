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
results.fila=await page.evaluate(()=>{
 const {p,walkers,locomotion,moveTraffic}=demo
 const row=walkers.filter(o=>!o.p&&o.x> -401&&o.x< -390&&o.z>10&&o.z<11.7)
 const push=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
 const check=(x,dt,sprint)=>{
  demo.pose(x,1.71,9.2,x,1.65,14.2)
  if(sprint)push('keydown','ShiftLeft')
  push('keydown','KeyW')
  let min=Infinity,first=null
  for(let i=0;i<Math.ceil(1.6/dt);i++){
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
  output.push({dt,sprint,min:Math.min(...tests.map(o=>o.min)),passes:tests.filter(o=>o.Z>11.75)})
 }
 return output
})
}finally{
 fs.writeFileSync('qa/v3-logica-fila.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
