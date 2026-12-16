import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/v3-ui'+(process.argv[2]||'')+'-',log=[]
const rec=entry=>{log.push(entry);fs.writeFileSync(prefix+'result.json',JSON.stringify(log,null,1));console.log(JSON.stringify(entry).slice(0,175))}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1152,height:648},hasTouch:true,offline:true})
page.setDefaultTimeout(16000)
page.on('pageerror',e=>rec({error:e.message}))
page.on('console',e=>{if((e.type()==='warning'||e.type()==='error')&&log.length<50)rec({console:e.text().slice(-390)})})
const wait=t=>page.waitForTimeout(t),key=async(k,d=120)=>{await page.keyboard.press(k);await wait(d)}
const hold=async(k,t)=>{await page.keyboard.down(k);await wait(t);await page.keyboard.up(k);await wait(100)}
const walk=async(cond)=>{await page.keyboard.down('w');try{await page.waitForFunction(cond)}finally{await page.keyboard.up('w')}}
const pose=async(...args)=>page.evaluate(a=>demo.pose(...a),args)
const shot=async(n,t=150)=>{
await wait(t)
const o=await page.evaluate(()=>{const {p,vehicles,walkers,state}=demo
return {x:p.x,z:p.z,y:p.y,a:p.a,look:p.look,ride:p.ride,drive:p.drive,speed:p.speed,indoor:p.indoors,action:document.querySelector('#interact').textContent,notice:document.querySelector('#notice').textContent,rain:state.rain,
 queue:walkers.filter(o=>o.x>-402&&o.x<-391&&o.z>10&&o.z<12.3&&!o.p).map(o=>[o.x,o.z,o.walk]),npc:walkers.filter(o=>o.voice).map(o=>[o.x,o.z,o.walk,Math.hypot(o.x-p.x,o.z-p.z)])}})
rec({n,...o});await page.screenshot({path:prefix+n+'.jpg',quality:90})
}
await page.goto(pathToFileURL('Buenos Aires.html').href+'?qa');await page.waitForFunction(()=>!!window.demo?.state?.running)
const run=async(id,fn)=>{if(process.argv[3]&&!process.argv[3].includes(id))return;try{await fn()}catch(e){rec({id,exception:e.stack});await shot(id+'-err')}}
await run('U1',async()=>{
await key('2');await shot('U1-door');await walk(()=>demo.p.ride==='steps');await shot('U1-steps');await shot('U1-steps2',700)
await walk(()=>demo.p.x>.64);await shot('U1-cab');await key('e');await shot('U1-up',1450);await key('e')
await page.waitForFunction(()=>demo.p.ride==='spiral');await shot('U1-spiral')
await walk(()=>demo.p.y>57.8);await shot('U1-half');await shot('U1-half2',820)
await walk(()=>demo.p.y>60.22);await shot('U1-end');await walk(()=>demo.p.ride==='top');await shot('U1-top')
await hold('ArrowRight',800);await shot('U1-turn');await key('e');await page.keyboard.down('Shift');await walk(()=>demo.p.ride==='return');await page.keyboard.up('Shift');await shot('U1-return')
await key('e');await page.waitForFunction(()=>demo.p.ride==='steps');await walk(()=>!demo.p.ride);await shot('U1-out')
})
await run('U2',async()=>{
await key('5');await key('e');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change);await key('c');await shot('U2-cab',480)
await hold('w',1580);await shot('U2-moving');await hold('Space',850);await shot('U2-brake')
const move=async(dx,dy=0)=>page.dispatchEvent('#view','pointermove',{pointerType:'mouse',movementX:dx,movementY:dy})
await page.mouse.move(580,339);await page.mouse.down()
for(let [n,dx,dy] of [['left',-420,0],['right',950,0],['floor',-530,410],['baseline',0,-410]]){
 await move(dx,dy);await shot('U2-'+n)
}
await page.mouse.up();await key('r');await shot('U2-rain',860);await shot('U2-rain2',510)
await page.setViewportSize({width:390,height:844});await shot('U2-portrait',480);await key('h');await key('Escape');await page.locator('#cam').tap();await shot('U2-mobileThird',300)
await page.locator('#cam').tap();await shot('U2-mobileFirst',430);await page.locator('#interact').tap()
await page.waitForFunction(()=>!demo.p.drive&&!demo.p.change);await shot('U2-out')
await page.setViewportSize({width:1152,height:648});await key('r')
})
await run('U3',async()=>{
await key('2');await key('x');await pose(-6,1.72,4.1,75,8,16,16);await shot('U3-fromDoor')
await pose(3,1.72,9,75,8,16,16);await shot('U3-mc')
await pose(7,1.72,38,-67,12,6,16);await shot('U3-west')
await pose(-12,1.72,-31,68,12,1,16);await shot('U3-east')
await pose(64,1.72,7,75,6,16,16);await shot('U3-nearMc')
await pose(-244,1.68,4.2,-248,.88,1.7,15);await shot('U3-auto')
await page.evaluate(()=>{let o=demo.vehicles.find(o=>o.parked);Object.assign(o,{x:1,z:-23,a:0,id:25,driver:6,bus:true,south:false})})
await pose(-3.39,2.04,-14.72,1,1.58,-23,15);await shot('U3-100')
await pose(-7,2.04,-21,1,1.58,-23,15);await shot('U3-100profile');await key('x')
})
await run('U4',async()=>{
await key('3');await shot('U4-queue');await shot('U4-queueB',660)
await walk(()=>demo.p.indoors);await shot('U4-inner');await key('e');await shot('U4-order')
await walk(()=>demo.p.z>27.5);await shot('U4-oven');await key('x')
await pose(-401.8,1.69,28.8,-401.86,1.68,31.4);await shot('U4-fire');await shot('U4-fireB',590)
await key('x');await key('7');await shot('U4-platform');await hold('w',700);await shot('U4-actor');await hold('w',500);await shot('U4-closer')
})
if(process.argv[3]==='extra')await run('extra',async()=>{
  await key('7');await shot('U4-platform2')
  await key('2');await walk(()=>demo.p.ride==='steps')
  for(let i=0;i<4;i++)await shot('U1-re'+i,115)
  await key('x')
  for(let [n,args] of Object.entries({
    'westN':[-61,1.7,-8,-65.5,10,-29,15],
    'westS':[-61,1.7,10,-65.5,10,28,15],
    'eastN':[69.5,1.7,-9,73.5,10,-29,15],
    'eastS':[69.5,1.7,9,73.5,14,25,15],
    'westF':[-61,1.7,-61,-65.5,12,-80,15],
    'eastF':[69.5,1.7,70,73.5,14,85,15]
  })){await pose(...args);await shot('U3-'+n,300)}
  await key('x');await key('5');await key('e');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change);await key('c');await wait(550)
  await page.setViewportSize({width:390,height:844});await wait(400)
  await page.mouse.move(190,340);await page.mouse.down()
  for(let [n,dx] of [['left',-265],['right',705]]){
    await page.dispatchEvent('#view','pointermove',{pointerType:'mouse',movementX:dx,movementY:0});await shot('U2-mobile-'+n,400)
  }
  await page.mouse.up()
})
}catch(e){rec({exception:e.stack});process.exitCode=1}finally{await browser.close()}
