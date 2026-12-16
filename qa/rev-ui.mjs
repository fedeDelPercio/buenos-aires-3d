import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/rev-ui'+(process.argv[2]||'')+'-'
const report=prefix+'result.json', log=[]
const rec=entry=>{log.push(entry);fs.writeFileSync(report,JSON.stringify(log,null,1));console.log(JSON.stringify(entry).slice(0,190))}
const url=pathToFileURL('Buenos Aires.html').href+'?qa'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1152,height:648},offline:true})
page.setDefaultTimeout(20000)
page.on('pageerror',e=>rec({error:e.message}))
page.on('console',e=>{if((e.type()==='warning'||e.type()==='error')&&log.length<65)rec({console:e.text().slice(-360)})})
const wait=t=>page.waitForTimeout(t),press=async(k,d=160)=>{await page.keyboard.press(k);await wait(d)}
const hold=async(k,t)=>{await page.keyboard.down(k);await wait(t);await page.keyboard.up(k);await wait(90)}
const shot=async(n,image=true)=>{
const o=await page.evaluate(()=>{
const {p,vehicles,walkers,state}=demo, c=p.change?.o??p.car??demo.nearest(p)
if(!window.qaCars)window.qaCars=new WeakMap()
if(c&&!window.qaCars.has(c))window.qaCars.set(c,window.qaN=(window.qaN||0)+1)
const tracked=vehicles.filter(c=>window.qaCars.has(c)).map(c=>[window.qaCars.get(c),c.x,c.z,c.id,c.occupied,c.driven,c.busy,c.parked,c.spin,c.door])
return {x:p.x,z:p.z,y:p.y,angle:p.a,speed:p.speed,drive:p.drive,id:p.id,spin:p.spin,steer:p.steer,change:p.change?.t,duration:p.change?.duration,car:window.qaCars.get(c),door:c?.door,driver:!!p.change?.driver,
tracked,driven:vehicles.filter(c=>c.driven).length,total:vehicles.length,depart:walkers.filter(c=>c.depart!=null).length,
queue:walkers.filter(o=>o.x>-402&&o.x<-391&&o.z>10&&o.z<12.3).map(o=>[o.x,o.z,o.walk]),time:state.time,rain:state.rain,indoors:p.indoors,ride:p.ride,
where:document.querySelector('#where')?.textContent,action:document.querySelector('#interact')?.textContent,notice:document.querySelector('#notice')?.textContent,paused:document.querySelector('#hud').classList.contains('paused'),controls:state.mode==='controls'?document.querySelector('#controls').innerText:null}
})
rec({n,...o});if(image)await page.screenshot({path:prefix+n+'.jpg',quality:91})
}
await page.goto(url);await page.waitForFunction(()=>!!window.demo?.state?.running);await wait(400)
await shot('start');await press('f');await press('v');await shot('noFV',false);await press('h');await shot('help');await press('Escape')
await press('5');await shot('cronos');await press('e',490);await shot('door');await press('p');await shot('pause');await wait(610);await shot('pauseB',false)
await press('p',60);await press('e',50);await press('e',245);await shot('exitDriver')
await page.waitForFunction(()=>demo.p.drive&&!demo.p.change);await wait(260);await shot('atWheel')
await page.keyboard.down('w');await wait(920);await page.keyboard.down('d');await wait(230);await shot('accel')
await page.keyboard.up('d');await press('e',80);await page.keyboard.up('w');await shot('noExit')
await press('c',150);await shot('dash');await hold('Space',970);await shot('brake')
await press('r',660);await shot('wiper');await wait(380);await shot('wiperB');await press('r')
await press('e',470);await shot('exit');await page.waitForFunction(()=>!demo.p.drive&&!demo.p.change);await wait(280);await shot('parked')
await press('e',300);await shot('again');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change);await shot('driveB',false)
await press('e',440);await press('1');await shot('released',false)
await press('m');await shot('map');await page.locator('[data-to="2"]').click();await wait(260);await shot('pizza')
await wait(790);await shot('queue');await press('e');await press('e');await shot('order')
await press('2');await shot('entrance');await press('e',500);await shot('stairs')
await page.waitForFunction(()=>demo.p.ride==='lift');await wait(370);await shot('lift')
await press('e',460);await shot('spiral');await press('e',430);await shot('top')
await press('e');await press('e');await shot('back',false)
await press('x')
for (let [name,args] of Object.entries({profile:[-248,1.6,6.6,-248,.76,1.7,15],front:[-244,1.65,4.2,-248,.88,1.7,15],nearPeople:[-401,1.65,8,-398,1.35,11.3,15],park:[-191,1.71,-135,-262,6,-176,16]})){
await page.evaluate(args=>demo.pose(...args),args);await wait(183);await shot(name)
}
await press('x');await page.setViewportSize({width:390,height:844});await press('5',300);await shot('narrow')
await press('m');await shot('narrowMap');await press('Escape');await press('h');await shot('narrowHelp')
}catch(e){rec({exception:e.stack});process.exitCode=1}finally{await browser.close()}
