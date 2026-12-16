import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import fs from 'node:fs'
const prefix='qa/v4-ui-retest-',html='Buenos Aires.html'
const out={bytes:fs.statSync(html).size,modified:fs.statSync(html).mtime,errors:[],states:[]}
const save=()=>fs.writeFileSync(prefix+'result.json',JSON.stringify(out,null,2))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1152,height:648},offline:true})
page.setDefaultTimeout(45000)
const key=k=>page.keyboard.press(k),wait=n=>page.waitForTimeout(n),pose=(...args)=>page.evaluate(a=>demo.pose(...a),args)
const shot=async(n,t=250)=>{
 await wait(t)
 const st=await page.evaluate(()=>{let {p,state}=demo;return {x:p.x,z:p.z,id:p.id,drive:p.drive,hour:state.hour,rain:state.rain,text:document.body.innerText.slice(0,230)}})
 const file=prefix+n+'.jpg'
 await page.screenshot({path:file,quality:92})
 const a=await sharp(file).extract({left:180,top:120,width:760,height:365}).greyscale().raw().toBuffer()
 const lit=+(a.filter(v=>v>32).length/a.length).toFixed(4)
 out.states.push({n,...st,lit});save();console.log(n,st.id,st.drive,lit)
}
page.on('pageerror',e=>out.errors.push(e.message))
page.on('console',e=>{if(['error','warning'].includes(e.type()))out.errors.push(e.text().slice(-400))})
await page.goto(pathToFileURL(html).href+'?qa');await page.waitForFunction(()=>!!window.demo?.state?.running)
await key('x')
for(let rain of [0,1]){await pose(9,1.72,-81,9,65,-45,15,rain);await shot('H2-cielo'+rain,510)}
await pose(29.386,1.72,175.08,27.716,.91,175.5,16);await shot('H3-puerta',400)
await pose(33.2,1.72,160,27.4,1,177,16);await shot('H1-darsena')
for(let id of [27,28,29]){
 const [x,z]=await page.evaluate(id=>{let o=demo.vehicles.find(o=>o.parked&&o.id===id);return [o.x,o.z]},id)
 await pose(x+.62,1.72,z-3.97,x,.59,z-1.8,16);await shot('H3-'+id+'frente')
 await pose(x+.6,1.72,z+4.1,x,.69,z+1.8,16);await shot('H3-'+id+'atras')
 await pose(x+4.65,1.72,z+1,x,.69,z,16);await shot('H1-'+id+'lado')
}
await key('x');await pose(29.386,1.72,175.08,27.716,.91,175.5,16);await wait(260)
await key('e');await page.waitForFunction(()=>demo.p.drive&&!demo.p.change)
for(let i=0;i<10;i++){await key('c');await shot('H4-'+i,[480,100,190][i%3])}
await key('e');await page.waitForFunction(()=>!demo.p.drive&&!demo.p.change);await shot('H4-salida')
}catch(e){out.errors.push(e.stack);process.exitCode=1}finally{save();console.log(out.errors);await browser.close()}
