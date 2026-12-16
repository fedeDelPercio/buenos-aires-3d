import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/v5-ui'+(process.argv[2]||'')+'-',html='Buenos Aires.html'
const out={bytes:fs.statSync(html).size,modified:fs.statSync(html).mtime,errors:[],states:[]}
const save=()=>fs.writeFileSync(prefix+'result.json',JSON.stringify(out,null,2))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:630},offline:true})
 page.setDefaultTimeout(25500)
 const key=k=>page.keyboard.press(k),wait=n=>page.waitForTimeout(n),pose=(...args)=>page.evaluate(a=>demo.pose(...a),args)
 const until=fn=>page.waitForFunction(fn),go=async(fn,k='w')=>{await page.keyboard.down(k);try{await until(fn)}finally{await page.keyboard.up(k)}}
 const shot=async(n,t=155)=>{
  await wait(t)
  const st=await page.evaluate(()=>{let {p,state,walkers}=demo,q=p.transit,o=q?.o||p.car
   return {x:p.x,z:p.z,a:p.a,id:p.id,drive:p.drive,bus:p.bus,transit:q?.z,line:o?.line,count:o?.people?.length,speed:p.drive?p.speed:o?.speed,stop:q?.stop,parked:o?.parked,t:state.time,prompt:document.querySelector('#interact').textContent,where:document.querySelector('#where').textContent,text:document.body.innerText.slice(0,300),sound:demo.soundState(),voices:walkers.filter(o=>o.voice).map(o=>[o.voice,+Math.hypot(o.x-p.x,o.z-p.z).toFixed(2),o.a,o.talk,o.spoken||0])}})
  await page.screenshot({path:prefix+n+'.jpg',quality:91,timeout:50000});out.states.push({n,...st});save();console.log(n,st.line,st.count,st.speed?.toFixed(1),st.transit?.toFixed(2),st.prompt)
 }
 page.on('pageerror',e=>out.errors.push(e.message))
 page.on('console',e=>{if(['error','warning'].includes(e.type()))out.errors.push(e.text().slice(-400))})
 await page.goto(pathToFileURL(html).href+'?qa',{timeout:100000,waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.demo?.state?.running,null,{timeout:100000})
 const test=async(id,fn)=>{if(process.argv[3]&&!process.argv[3].includes(id))return;try{await fn()}catch(e){out.errors.push(id+': '+e.stack);await shot(id+'-err')}}
 const turn=a=>page.evaluate(a=>demo.p.a+=a,a)
 await test('U1',async()=>{
  await key('m');await shot('U1-mapa',420);await page.locator('button[data-to="7"]').click();await shot('U1-anden')
  await key('e');await shot('U1-salon',350)
  await turn(1.28);await shot('U1-izquierda');await turn(-2.56);await shot('U1-derecha');await turn(1.28)
  await go(()=>demo.p.transit?.z<-.45);await shot('U1-medio')
  await go(()=>demo.p.transit?.z<-4.79);await shot('U1-fondo')
  await turn(Math.PI);await shot('U1-vuelta')
  await key('b');await shot('U1-timbre');await until(()=>demo.p.transit?.o.speed<.1);await shot('U1-frenado')
  await key('e');await shot('U1-salida')
 })
 async function drive(name){
  await shot(name+'-anden',100);await key('e');await shot(name+'-salon',260);await key('e');await shot(name+'-cabina',310)
  await page.keyboard.down('w');await wait(1400);await page.keyboard.down('d');await wait(320);await page.keyboard.up('d');await page.keyboard.up('w')
  await key('c');await shot(name+'-externa',150);await go(()=>Math.abs(demo.p.speed)<.1,'Space');await shot(name+'-freno')
  await key('e');await shot(name+'-pie')
  await go(()=>demo.p.transit?.z<-.52);await shot(name+'-puerta');await key('e');await shot(name+'-salida')
 }
 await test('U2',async()=>{await key('8');await drive('U2-a')})
 await test('U2',async()=>{
  await key('7')
  out.station=await page.evaluate(()=>{
   const {routes,vehicles,p,state,moveTraffic}=demo
   for(let i=0;i<1500;i++){
    const o=vehicles.find(o=>o.bus&&!o.parked&&o.line!=100&&o.hold>3.5&&Math.abs(o.t-o.lastStop)<.08&&o.speed<.1)
    if(o){
     const c=Math.cos(o.a),s=Math.sin(o.a)
     demo.pose(o.x-2.55*c+4.64*s,1.72,o.z+2.55*s+4.64*c,o.x+4.6*s,1.56,o.z+4.6*c,16)
     return {i,line:o.line,x:o.x,z:o.z,hold:o.hold,lastStop:o.lastStop,t:o.t,people:o.people.length}
    }
    moveTraffic(.04,(state.time+i*.04)%24,p)
   }
   throw Error('No se encontró otra unidad en parada')
  });save()
  await drive('U2-b')
 })
 await test('U3',async()=>{
  await key('5');await wait(270);await key('e');await until(()=>demo.p.drive&&!demo.p.change);await key('c');await shot('U3-cabina')
  await go(()=>demo.p.speed>2);await shot('U3-avance');await go(()=>Math.abs(demo.p.speed)<.1,'Space');await key('e')
  await until(()=>!demo.p.drive&&!demo.p.change);await shot('U3-salida')
 })
 await test('U3',async()=>{
  if(!await page.evaluate(()=>demo.soundState().audible))await page.locator('#sound').click()
  for(const [k,n,x,z,y] of [['7','parada',-4.16,175.66,2.12],['3','julio',-405.3,10.12,1.71]]){
   await key(k);await shot('U3-'+n+'-base',290)
   for(let [side,a] of [['frente',0],['oblicua',.87],['lado',1.53]]){
    await page.evaluate(([x,z,y,a,n])=>{let o=demo.walkers.find(v=>v.voice===n),b=o.home[2]+a;demo.pose(x+.95*Math.sin(b),y,z+.95*Math.cos(b),x,y-.125,z,16)},[x,z,y,a,n])
    await shot('U3-'+n+'-'+side,360)
   }
  }
 })
 await test('U3',async()=>{
  await key('x')
  for(let id of [0,1,2,27,28,29]){
   await page.evaluate(id=>{let o=demo.vehicles.find(v=>v.parked&&!v.bus);Object.assign(o,{x:1,z:-23,a:0,id,people:[],driver:6,bus:false,south:false});demo.pose(3.72,1.32,-19.34,1,.794,-23,14,0)},id)
   await shot('U3-modelo'+id,230)
  }
 })
}catch(e){out.errors.push(e.stack);process.exitCode=1}finally{save();console.log(out.errors);await browser.close()}
