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
 await page.keyboard.press('1')
 results.approach=await page.evaluate(()=>{
   const {p,state,vehicles,routes,nearest,bodyGap,moveTraffic}=demo
   let c=vehicles.find(o=>o.speed>4&&!o.parked&&!o.bus&&o.z< -154&&o.z>-245&&o.x< -6&&o.x> -24&&Math.cos(o.a)>.95)
   if(!c)c=vehicles.find(o=>!o.bus&&o.speed>4&&Math.abs(o.x)<45&&Math.abs(o.z)>150)
   const route=routes.find(r=>r.cars.includes(c))
   const [x,z]=route.at(c.t+12)
   demo.pose(x,1.71,z,c.x,1.55,c.z,15)
   window.target=c
   const result={start:{x:c.x,z:c.z,speed:c.speed,bodyGap:bodyGap(c,x,z),player:[x,z]},route:routes.indexOf(route),cars:vehicles.length}
   let min=Infinity
   for(let i=0;i<360;i++){moveTraffic(1/60,1,p);min=Math.min(min,bodyGap(c,x,z))}
   return {...result,end:{x:c.x,z:c.z,speed:c.speed,bodyGap:bodyGap(c,x,z),nearest:nearest(p)===c,min}}
 })
 await page.waitForTimeout(200)
 await page.screenshot({path:'qa/rev-logica-retest-approach.jpg',quality:82})
 await page.keyboard.press('e')
 results.board=await page.evaluate(()=>{
   const {p,vehicles,routes,exchange}=demo
   const start=p.change?.o===target
   for(let i=0;i<340&&p.change;i++)exchange(p,1/60)
   return {start,drive:p.drive,sameCar:p.car===target,route:routes.filter(r=>r.cars.includes(target)).length,count:vehicles.filter(o=>o===target).length,total:vehicles.length,controlled:vehicles.filter(o=>o.driven).length}
 })
 await page.waitForTimeout(200)
 await page.screenshot({path:'qa/rev-logica-retest-board.jpg',quality:82})
 results.sim=await page.evaluate(()=>{
   const {p,vehicles,routes,walkers,advanceCar,bodyGap,overlap,moveTraffic,collide}=demo
   demo.go(0)
   const result={walls:[],walk:[],car:[],people:[],npc:[]}
   for(let x0 of [-240,-255.5,-402,-401,-403]){
    let x=x0,z=x0< -350?5.74:-131
    for(let i=0;i<300;i++) [x,z]=collide(x,z+3.25/60,.31)
    result.walls.push({x0,x,z})
    if(x0>-350)for(let Z=-127.7;Z< -125.45;Z+=.2)result.walk.push([x0,Number(Z.toFixed(2)),collide(x0,Z,.31)])
   }
   const wait=walkers.find(w=>!w.p&&w.home&&w.x< -390),walk=walkers.find(w=>w.p)
   const reset=()=>{
    routes.length=0;vehicles.length=0;walkers.length=0
    const car={x:0,z:25,a:0,driven:true,id:0,speed:0,spin:0,parked:true}
    Object.assign(p,car,{drive:true,change:null,car,indoors:false});vehicles.push(car)
   }
   for(let bus of [false,true])for(let dir of [1,-1])for(let a of [Math.PI/2,Math.PI,Math.PI*.75]){
     reset()
     let o={x:0,z:25+dir*13,a,bus,id:bus?15:4,parked:true,speed:0}
     vehicles.push(o)
     let max=-Infinity
     for(let i=0;i<180;i++){advanceCar(p,dir>0?20:-7,0,1/60);max=Math.max(max,overlap(p,o))}
     let z=p.z,carSpeed=p.car.speed,stopped=p.speed===0
     for(let i=0;i<30;i++)advanceCar(p,-dir*5,0,1/60)
     result.car.push({bus,dir,a,max,z,stopped,carSpeed,retreat:dir*(z-p.z)})
   }
   for(let bus of [false,true])for(let a of [Math.PI/2,Math.PI]){
     reset()
     let east=a===Math.PI/2
     const at=t=>east?[-16+t,25,a]:[0,41-t,a]
     let o={x:at(0)[0],z:at(0)[1],a,bus,id:bus?15:4,speed:10,t:0,east,spin:0}
     vehicles.push(o);routes.push({at,cars:[o],east,len:300,stops:[],max:12})
     let max=-Infinity
     for(let i=0;i<300;i++){moveTraffic(1/60,east?13:1,p);max=Math.max(max,overlap(p,o))}
     let stopped=o.speed===0,t=o.t
     for(let i=0;i<60;i++){advanceCar(p,-5,0,1/60);moveTraffic(1/60,east?13:1,p)}
     result.npc.push({bus,east,stopped,t,resume:o.t-t,max,retreat:25-p.z})
   }
   result.wallsSide=[]
   for(let x0 of [-240,-255.5])for(let dir of [1,-1])for(let z0 of [-127.7,-127.2,-126.7,-126.1,-125.5]){
    let x=x0-dir*.85,z=z0
    for(let i=0;i<30;i++) [x,z]=collide(x+dir*.06,z,.31)
    result.wallsSide.push({x0,z0,dir,x,z,crossed:dir*(x-x0)>0})
   }
   for(let waiting of [true,false])for(let sign of [1,-1])for(let retreat of [true,false]){
     reset()
     const z=25+sign*6
     let w={...(waiting?wait:walk),x:0,z,a:0,home:[0,z,0],p:waiting?undefined:[-1,z,1,z],len:2,v:1,t:1,ready:true,walk:0}
     walkers.push(w)
     let min=Infinity,fall=0
     for(let i=0;i<180&&w.fallTime==null;i++){
       advanceCar(p,sign*7,0,1/60);moveTraffic(1/60,1,p)
       min=Math.min(min,bodyGap(p,w.x,w.z))
     }
     let struck=w.fallTime!=null,stopped=p.speed===0,carSpeed=p.car.speed
     for(let i=0;i<500;i++){
       if(retreat&&i<40)advanceCar(p,-sign*4,0,1/60)
       moveTraffic(1/60,1,p)
       min=Math.min(min,bodyGap(p,w.x,w.z));fall=Math.max(fall,w.fall||0)
     }
     result.people.push({waiting,retreat,sign,struck,stopped,carSpeed,min,fall,recovered:w.fallTime==null&&!w.recover,finalWalk:w.walk,distance:Math.hypot(w.x,w.z-z)})
   }
   reset()
   return result
 })
 console.log(JSON.stringify({errors:results.errors,approach:results.approach,board:results.board,people:results.sim.people,crossed:results.sim.wallsSide.filter(w=>w.crossed)},null,1))
}finally{
 fs.writeFileSync('qa/rev-logica-retest.json',JSON.stringify(results,null,2))
 await browser.close()
}

