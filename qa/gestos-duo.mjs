import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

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
  assert.deepEqual(errors,[])
} finally {
  if(errors.length) console.log(errors.slice(0,4))
  await browser?.close()
  site.close()
}
