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
const flow=()=>{
 const {routes,vehicles,moveTraffic,p,overlap}=demo
 Object.assign(p,{x:9,z:-81,drive:false})
 const parked=vehicles.filter(o=>o.bus&&o.parked).map(o=>[o.x,o.z,o.id,o.occupied])
 const ids=new Map(),V=[],lanes=[],last=[],flow=new Array(routes.length).fill(0),idle=[],windows=[],stalls=[],stops=[]
 routes.forEach((r,k)=>r.cars.forEach(o=>{ids.set(o,V.length);lanes.push(k);V.push(o);last.push(r.east?o.x:o.z);idle.push(0)}))
 let max=0,maxCentral=0,penetrations=0,worst=0,worstPair=null,pairs=0,mainPenetration=0
 const secs=180,dt=.05
 const dist=V.map(o=>0),pre=V.map(o=>[o.x,o.z])
 for(let j=0;j<secs*20;j++){
   moveTraffic(dt,4+j*dt,p)
   for(let k=0;k<V.length;k++){
     let o=V[k],lane=lanes[k],a=last[k],b=o.east?o.x:o.z,gate=o.east?78:55
     if(Math.abs(b-a)<20&&(a<=gate&&b>gate||a>=-gate&&b< -gate)) flow[lane]++
     const d=Math.hypot(o.x-pre[k][0],o.z-pre[k][1]);if(d<5)dist[k]+=d
     pre[k][0]=o.x;pre[k][1]=o.z
     last[k]=b
     idle[k]=o.speed<.1?idle[k]+1:0
     max=Math.max(max,idle[k]);if(lane<14)maxCentral=Math.max(maxCentral,idle[k])
     if(idle[k]===600&&stalls.length<14)stalls.push({t:j*dt,lane,x:o.x,z:o.z})
     if(idle[k]===1200&&stops.length<14)stops.push({t:j*dt,lane,x:o.x,z:o.z})
   }
   if(j%2===0){
     const cells=new Map()
     for(let o of vehicles){
       const b=Math.floor(o.x/14)*500+Math.floor(o.z/14)
       for(let i=-1;i<=1;i++)for(let h=-1;h<=1;h++){
         const near=cells.get(b+i*500+h)
         if(!near)continue
         for(let n of near){
           if(Math.abs(n.x-o.x)>13||Math.abs(n.z-o.z)>13)continue
           const d=overlap(n,o);pairs++
           if(d>.001){
             penetrations++
             if(Math.abs(o.x)<90&&Math.abs(o.z)<130)mainPenetration++
             if(d>worst){worst=d;worstPair=[j*dt,[lanes[ids.get(o)],o.x,o.z],[lanes[ids.get(n)],n.x,n.z]]}
           }
         }
       }
       if(!cells.has(b))cells.set(b,[])
       cells.get(b).push(o)
     }
   }
   if((j+1)%1200===0){
      const sum=ar=>ar.reduce((a,b)=>a+b,0)
      windows.push({julioSur:sum(flow.slice(0,10).filter((v,k)=>k%2===0)),julioNorte:sum(flow.slice(0,10).filter((v,k)=>k%2)),corrientes:flow[10]+flow[11],metroNorte:flow[12],metroSur:flow[13],side:flow.slice(14)})
      flow.fill(0)
   }
 }
 let models={}
 for(let i=0;i<V.length;i++){
  const o=V[i];if(!o.bus)continue;const id=o.bus?'bus.'+o.id:''+o.id
  ;(models[id]??=[]).push(Math.round(dist[i]))
 }
 return {parked,models,vehicles:vehicles.length,secs,dt,windows,max:max*dt,maxCentral:maxCentral*dt,stalls,stops,pairs,penetrations,worst,worstPair,mainPenetration}
}
 results.normal=await page.evaluate(flow)
 results.park=await page.evaluate(()=>{
  const {p,routes}=demo
  const key=code=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}))}
  key('Digit8');key('KeyE');key('KeyE')
  const o=p.car
  key('KeyE');key('Digit1')
  return o&&[o.x,o.z,o.parked,o.occupied,o.driven,routes.some(r=>r.cars.includes(o)),!!p.transit]
 })
 results.parked=await page.evaluate(flow)
}finally{
 fs.writeFileSync('qa/v5-logica-flujo.json',JSON.stringify(results,null,2))
 console.log(JSON.stringify(results))
 await browser.close()
}
