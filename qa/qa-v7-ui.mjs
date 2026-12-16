import {chromium} from "playwright"
import {pathToFileURL} from "node:url"
import {resolve} from "node:path"
import fs from "node:fs"
const browser=await chromium.launch({channel:"chrome",headless:true,args:["--ignore-gpu-blocklist","--enable-webgl","--enable-unsafe-swiftshader"]})
const out={errors:[],states:{}}
const tag = process.argv[2] || 'a'
const put=()=>fs.writeFileSync('qa/qa-v7-ui-'+tag+'.json',JSON.stringify(out,null,2))
try {
const page=await browser.newPage({viewport:{width:390,height:844},offline:true})
page.on("console",m=>{if(m.type()==="error")out.errors.push(m.text())});page.on("pageerror",e=>out.errors.push(e.message))
const snap=async(name,ms=350)=>{await page.waitForTimeout(ms);await page.screenshot({path:'qa/qa-v7-ui-'+tag+'-'+name+'.jpg'})}
const key=k=>page.keyboard.press(k)
const click=sel=>page.locator(sel).click({timeout:4000})
const scene=async id=>{await key("j");await click('[data-scene="'+id+'"]');await page.waitForTimeout(400)}
const check=async(name)=>{const state=await page.evaluate(()=>{
 const {p,state,eventPrompt,festival,vehicles,walkers}=demo
 const s=festival.sites.find(s=>s.key==="ayuda")
 return {menu:state.mode,x:p.x,z:p.z,km:p.speed,drive:p.drive,isBus:p.bus,ride:p.ride,transit:!!p.transit,action:eventPrompt(),game:document.querySelector("#interact").textContent,line:document.querySelector("#linea").textContent,active:s.active,t:s.elapsed,done:s.finished,meters:s.meters,assist:s.assist,crashes:s.car?vehicles.filter(v=>v!==s.car&&demo.overlap(v,s.car)>0).length:0,inside:s.car?walkers.filter(w=>!w.invisible&&demo.bodyGap(s.car,w.x,w.z)<.19).length:0,actors:s.actors.map(o=>[o.x,o.z]),reserved:s.car?.reserved,area:document.querySelector("#where").textContent,hasStreet:!!document.querySelector('#street'),sceneCount:document.querySelectorAll('[data-scene]').length,scrollX:document.querySelector('section').scrollWidth-document.querySelector('section').clientWidth}
});out.states[name]=state;put();console.log(name,state.menu,state.t,state.meters,state.action,state.line.slice(0,25))}
await page.goto(pathToFileURL(resolve("Buenos Aires.html")).href+'?qa')
await page.waitForFunction(()=>!!window.demo)
await key("j");await check('menu');await page.keyboard.down('w');await key('f');await page.waitForTimeout(550); await page.keyboard.up('w');await check("menuW")
await page.locator('[data-scene="musico"]').scrollIntoViewIfNeeded()
await snap('mobile-bottom');await click('[data-scene="musico"]');await snap('musico-mob');await check("musico")
await key("1");await page.waitForTimeout(350);await check("back")
await scene("musico");await check("musico2");await key("1")
await page.setViewportSize({width:1110,height:690})
await scene("ayuda");await check("start");await key("e");await page.waitForTimeout(230);await check("e")
await key("f");await snap("f",600);await check("progress");await snap('behind',870);await check("behind");await snap("finish",1650);await check("finish")
await scene("ayuda");await check("again");await click("#eventUse");await page.waitForTimeout(620);await check("click")
await click("#eventUse");await page.waitForTimeout(480);await check("release");await page.keyboard.down("s");await page.waitForTimeout(960);await page.keyboard.up("s");await check("walkAway")
await scene("ayuda");await check("ignored");await page.waitForFunction(()=>demo.festival.sites.find(s=>s.key==='ayuda').finished,null,{ timeout:47000 }).catch(()=>out.errors.push("timeout ignored"));await check("alone");await snap("alone")
for (let i of [1,2,3]) {await scene('taxi');await snap('taxi'+i,540);await check('taxi'+i)}
for(const id of ['3','7','8','e','e']){await key(id);await page.waitForTimeout(490);await check("go"+id+(id==="e"?Object.keys(out.states).length:""))}
await page.mouse.move(30,260);await page.mouse.down();await page.mouse.move(1040,260,{steps:9});await snap("bus");await page.mouse.up()
await key('1');await page.evaluate(()=>{demo.go(1);Object.assign(demo.p,{ride:'top',x:.21,z:-.51,y:61.775,a:.1,pitch:-.06});Object.assign(demo.state,{hour:19.283,auto:false})})
await page.waitForTimeout(500);await key("e");await page.waitForTimeout(500);await check("down")
for(const id of ["medias","cafe","trapito","limpia","musico"]){await scene(id);await check("initial"+id);if(await page.locator("#eventUse").isHidden()){await page.keyboard.down('w');await page.waitForTimeout(720);await page.keyboard.up('w');await check("close"+id)}await key("f");await snap("after"+id,390);await check("after"+id)}
}finally{put();await browser.close()}
