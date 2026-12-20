import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { via, andenOeste } from '../src/lanusPlano.js'

// Run only against the compiled game and relay on loopback.
const site = host(5287)
const errors = []
const dir = 'backups/gestos-duo'
const base = 'http://127.0.0.1:5287/?liviano&qa'
let browser
try {
  await mkdir(dir, {recursive:true})
  browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'],
  })
  async function open(hash = '') {
    const page = await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror', e=>{errors.push(e.message); console.error(e.message)})
    page.on('console', m=>{if(m.type()==='error') errors.push(m.text().slice(0,120))})
    await page.goto(base + hash,{waitUntil:'commit'})
    await page.waitForFunction(()=>!!window.demo&&!document.querySelector('#loading'),null,{timeout:95000})
    return page
  }
  const a = await open()
  await a.keyboard.press('n')
  await a.fill('#apodo','Lola')
  await a.click('#crearSala')
  await a.waitForFunction(()=>demo.online.status.uid)
  const hash = new URL(await a.inputValue('#linkSala')).hash
  assert.match(hash,/^#sala=[0-9a-f]{24}$/)
  await a.keyboard.press('Escape')
  const b = await open(hash)
  for (const page of [a,b]) {
    await page.waitForFunction(()=>demo.online.status.roster.length===2)
    if (await page.locator('#salirSala').isVisible()) await page.keyboard.press('Escape')
  }
  await a.evaluate(()=>demo.pose(5,1.69,-32,5,1.35,-34,15))
  await b.evaluate(()=>demo.pose(5,1.69,-34,5,1.65,-32,15))
  for (const [key,name] of [['4','Puños'],['5','Cuchillo'],['6','Granada']]) {
    await b.keyboard.press(key)
    await a.waitForFunction(([key,name])=>{
      const item=demo.scene.getObjectByName(name)
      return demo.p.friends[0]?.pulse?.arcade===Number(key)-3 && item?.visible && item.children.length===(key==='4'?1:2)
    },[key,name],{timeout:10000})
    await a.screenshot({path:dir+'/remoto-'+key+'.jpg', quality:92})
    await b.screenshot({path:dir+'/local-'+key+'.jpg', quality:92})
    if (key==='4') {
      const seq = await a.evaluate(()=>demo.p.friends[0].pulse.seq)
      await b.mouse.click(480,270)
      await a.waitForFunction(seq=>demo.p.friends[0].pulse.seq!==seq,seq,{timeout:6000})
    }
    console.log('OK · '+name+' en la sala')
  }
  await b.keyboard.press('q')
  await a.waitForFunction(()=>!demo.scene.getObjectByName('Granada'),null,{timeout:7500})
  await b.waitForFunction(()=>demo.online.status.cityStamp>0,null,{timeout:16000})
  await a.evaluate(()=>demo.pose(-101,1.71,2601,-101,14,2680,16))
  await b.evaluate(()=>demo.pose(-97,1.71,2603,-97,14,2680,16))
  await a.waitForFunction(()=>demo.p.friends.some(q=>q.z>2599&&q.z<2606),null,{timeout:14000})
  await a.evaluate(()=>demo.pose(-1294,1.71,4428,-1276,3,4425,18))
  await b.evaluate(()=>demo.pose(-1289,1.71,4427,-1294,2,4428,18))
  await a.waitForFunction(()=>demo.p.friends.some(q=>q.x<-1280&&q.z>4423&&q.z<4432),null,{timeout:14000})
  await a.keyboard.press('m')
  await a.locator('[data-cat="equipo"]:visible').click()
  await a.locator('#listaEquipo').getByText(/Porteño|Visitante/).first().waitFor()
  await a.screenshot({path:dir+'/lanus-equipo.jpg',quality:92})
  console.log('OK · tránsito sincronizado y presencia en Constitución y Lanús')
  await a.keyboard.press('Escape')
  for(const [i,page] of [a,b].entries()){
    const [x,z]=via(-10.8,-9+i*0.46)
    await page.evaluate(([x,z,y])=>demo.pose(x,y,z,x+5,y,z,16),[x,z,1.715+andenOeste.altura])
    await page.waitForFunction(()=>demo.roca.prompt().includes('Constitución'),null,{timeout:9000})
  }
  await Promise.all([a,b].map(page=>page.keyboard.press('e')))
  for(const page of [a,b]){
    await page.waitForFunction(()=>demo.roca.status.phase==='llegada'&&demo.roca.status.station==='constitucion',null,{timeout:15000})
    await page.waitForFunction(()=>demo.p.friends.some(q=>q.space==='roca-constitucion'&&q.z>2765),null,{timeout:10000})
  }
  await Promise.all([a,b].map(page=>page.keyboard.press('e')))
  for(const page of [a,b]) await page.waitForFunction(()=>!demo.roca.inside&&demo.p.z>2765&&demo.p.z<2784)
  console.log('OK · dos jugadores suben y bajan del Roca en la misma sala')
  assert.deepEqual(errors,[])
} finally {
  if(errors.length) console.log(errors.slice(0,4))
  await browser?.close()
  site.close()
}
