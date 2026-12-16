import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const prefix='qa/v4-ui'+(process.argv[2]||'')+'-',html='Buenos Aires.html'
const out={bytes:fs.statSync(html).size,modified:fs.statSync(html).mtime,errors:[],states:[]}
const save=()=>fs.writeFileSync(prefix+'result.json',JSON.stringify(out,null,2))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1152,height:648},offline:true})
page.setDefaultTimeout(10500)
const key=k=>page.keyboard.press(k),wait=n=>page.waitForTimeout(n),pose=(...args)=>page.evaluate(a=>demo.pose(...a),args)
const shot=async(n,t=180)=>{
 await wait(t)
 const st=await page.evaluate(()=>{let {p,state}=demo;return {x:p.x,z:p.z,id:p.id,drive:p.drive,indoor:p.indoors,hour:state.hour,rain:state.rain,text:document.body.innerText.slice(0,230)}})
 await page.screenshot({path:prefix+n+'.jpg',quality:92});out.states.push({n,...st});save();console.log(n,st.id,st.drive,st.rain.toFixed(2))
}
page.on('pageerror',e=>out.errors.push(e.message))
page.on('console',e=>{if(['error','warning'].includes(e.type()))out.errors.push(e.text().slice(-400))})
await page.goto(pathToFileURL(html).href+'?qa');await page.waitForFunction(()=>!!window.demo?.state?.running,null,{timeout:30000})
const test=async(id,fn)=>{if(process.argv[3]&&!process.argv[3].includes(id))return;try{await fn()}catch(e){out.errors.push(id+': '+e.stack);await shot(id+'-err')}}
const board=async()=>{await key('e');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change)}
const exit=async()=>{await key('e');await page.waitForFunction(()=>!demo.p.drive&&!demo.p.change)}
if(process.argv[3]==='extra')await test('extra',async()=>{
 await key('5')
 for(let rain of [0,1]){await pose(9,1.72,-81,9,65,-45,15,rain);await shot('U2-cielo'+rain,500)}
 await pose(29.386,1.72,175.08,27.716,.91,175.5,16);await shot('U3-puerta',400)
 await board();await key('c');await shot('U3-cabina',470);await shot('U3-cabinaB',650);await exit();await shot('U3-salida')
})
await test('U1',async()=>{
 await key('x')
 const places={Farmacity:[-235,1.71,1,-240,3,13],Broadway:[-166,1.71,4,-174,4,-13],Apolo:[-409,1.71,-.5,-415,4,13],Inmortales:[-402,1.71,0,-403,3,-13],Mc:[61,1.71,5,77,6,17]}
 for(let h of [15,22])for(let [name,a] of Object.entries(places)){await pose(...a,h,0);await shot('U1-'+h+name,230)}
 await key('x');await key('3');await shot('U1-entrada');await page.keyboard.down('w')
 try{await page.waitForFunction(()=>demo.p.indoors)}finally{await page.keyboard.up('w')}
 await shot('U1-salon')
})
await test('U2',async()=>{
 await key('1');await pose(9,1.72,-81,9,65,-45,15,0);await key('r');await page.waitForFunction(()=>demo.state.rain>.74);await shot('U2-cielo')
 await pose(-15,1.72,-60,0,22,0,18,1);await page.keyboard.down('w');await shot('U2-avenida');await shot('U2-avenidaB',490);await page.keyboard.up('w')
 await key('5');await wait(230);await board();await shot('U2-auto');await key('c');await shot('U2-lluvia',450);await shot('U2-lluviaB',250);await shot('U2-lluviaC',260)
 await key('r');await page.waitForFunction(()=>demo.state.rain<.02);await shot('U2-despejado',640);await exit()
})
await test('U3',async()=>{
 await key('5')
 for(let id of [27,28,29]){
  const [x,z]=await page.evaluate(id=>{let o=demo.vehicles.find(o=>o.parked&&o.id===id);return [o.x,o.z]},id)
  await key('x');await pose(x+4.2,1.72,z-.5,x,.83,z,16);await shot('U3-'+id+'lado')
  await pose(x+2.41,1.72,z-4.4,x,.87,z,16);await shot('U3-'+id+'frente')
  await key('x');await pose(x+1.67,1.72,z-.42,x,.91,z,16);await shot('U3-'+id+'puerta')
  await board();await key('c');await shot('U3-'+id+'cabina',480);await exit();await shot('U3-'+id+'salida')
 }
})
}catch(e){out.errors.push(e.stack);process.exitCode=1}finally{save();console.log(out.errors);await browser.close()}
