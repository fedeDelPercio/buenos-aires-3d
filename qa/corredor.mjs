import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const folder = 'backups/corredor-qa'
await mkdir(folder,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5388,strictPort:true,hmr:false,watch:null}})
let browser
const errors=[]
try {
  await server.listen()
  browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1152,height:648}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,450)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))})
  await page.goto(server.resolvedUrls.local[0]+'?qa&liviano',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.demo&&!document.querySelector('#loading'),null,{timeout:145000})
  const snap=n=>page.screenshot({path:folder+'/'+n+'.jpg',quality:93})
  const facts=await page.evaluate(async()=>{
    const { sueloLibre, map }=await import('/src/city.js')
    const { callesSur, seguirSur }=await import('/src/corredorCalles.js')
    const edges=new Map()
    for(const [name,points,kind] of callesSur) {
      if(kind==='pedestrian'||name.startsWith('Metrobús'))continue
      for(let i=1;i<points.length;i++) {
        for(const [from,to] of [[points[i-1],points[i]],[points[i],points[i-1]]]){
          const id=from.join(',')
          if(!edges.has(id))edges.set(id,[])
          edges.get(id).push(to.join(','))
        }
      }
    }
    const nearest=(x,z)=>[...edges.keys()].map(key=>[key,...key.split(',').map(Number)])
      .reduce((best,[key,X,Z])=> {
        const d=Math.hypot(x-X,z-Z)
        return d<best.d?{key,d}:best
      },{d:Infinity})
    const from=nearest(-34,534),to=nearest(-101,2669)
    const visited=new Set([from.key]), pending=[from.key]
    for(let i=0;i<pending.length&&!visited.has(to.key);i++)
      for(const next of edges.get(pending[i])||[])if(!visited.has(next)){
        visited.add(next)
        pending.push(next)
      }
    return {
      aerial:demo.collide(-90,2420,1.2),
      south:demo.collide(-100,3040,1.2),
      sides:demo.collide(-700,1650,1.2),
      roads:map.streets.filter(([,p])=>p.some(([x,z])=>z>1550&&x>-550&&x<525)).length,
      left:map.streets.some(([,p])=>p.some(([x,z])=>z>2190&&x<-370)),
      right:map.streets.some(([,p])=>p.some(([x,z])=>z>2190&&x>330)),
      seam:seguirSur('Avenida 9 de Julio',1).filter(([x,z])=>z<950&&!sueloLibre(x,z,1.4)).slice(0,5),
      lanus:demo.collide(-1298,4428,1.2),
      traffic:demo.vehicles.filter(v=>v.z>640&&v.z<2650&&!v.parked).length,
      connected:from.d<8&&to.d<8&&visited.has(to.key),
    }
  })
  console.log(facts)
  assert.deepEqual(facts.aerial,[-90,2420])
  assert.equal(facts.south[1],2970)
  assert.equal(facts.sides[1],1474)
  assert(facts.connected&&facts.left&&facts.right&&facts.roads>100&&facts.traffic>25)
  assert.deepEqual(facts.seam,[])
  assert(Math.abs(facts.lanus[0]+1298)<3&&facts.lanus[1]>4350)
  await page.evaluate(async()=>{
    const { emptyCar }=await import('/src/vidaExtra.js')
    const o=emptyCar(-33,501,-0.012,0,0,9900)
    demo.pose(-33,2,501,-33,2,570,15)
    Object.assign(demo.p,{car:o,id:o.id,drive:true,a:-0.012,x:o.x,z:o.z,speed:10})
    o.driven=true
    const passing=[demo.p.z]
    for(let t=0;t<180;t++) {
      demo.advanceCar(demo.p,9,-0.02,1/60)
      if(t%30===29)passing.push(demo.p.z)
    }
    window.crossed=passing
  })
  const crossed=await page.evaluate(()=>window.crossed)
  console.log('Cruce de Rivadavia en auto:',crossed.map(Math.round))
  assert(crossed.at(-1)>523)
  await page.evaluate(()=>demo.pose(-65,1.7,824,-60,53,939,16))
  await snap('01-evita')
  await page.evaluate(()=>demo.pose(-81,1.7,1468,-112,8,1453,16))
  await snap('02-uade')
  await page.evaluate(()=>demo.pose(-70,1.7,2082,-70,3,2251,21,1))
  await snap('03-corredor-lluvia')
  await page.evaluate(()=>demo.pose(-101,1.7,2597,-101,13,2680,16))
  await snap('04-constitucion')
  await page.evaluate(()=>demo.pose(-101,1.7,2715,-101,12,2760,20))
  await snap('05-hall')
  await page.evaluate(()=>demo.pose(-1295,1.7,4428,-1210,4,4438,17))
  await snap('06-casares')
  await page.evaluate(()=>demo.pose(-141,1.7,3599,-145,4,3675,17))
  await snap('07-quindimil')
  await page.keyboard.press('m')
  await page.locator('#dest[data-lanus]').waitFor()
  const names=await page.locator('#dest [data-group="lanus"]:visible').allTextContents()
  assert(names.some(n=>/Casares/.test(n))&&names.some(n=>/Quindimil/.test(n)))
  await snap('08-mapa-lanus')
  await page.locator('#z-travel').click()
  await page.waitForFunction(()=>Math.abs(demo.p.x)<30&&Math.abs(demo.p.z)<100)
  assert.deepEqual(errors,[])
  console.log('OK · corredor, tránsito, destinos y regreso a Capital')
} finally {
  if(errors.length)console.log(errors.slice(0,7))
  await browser?.close()
  await server.close()
}
