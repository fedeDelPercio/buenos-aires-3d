import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const offline = process.argv.includes('--offline')
const vite = offline ? null : await createServer({ server: { host: '127.0.0.1', port: 5299, strictPort: true, hmr: false, watch: null } })
let browser
try {
  await vite?.listen()
  const out = 'backups/vecino'
  await mkdir(out, {recursive:true})
  browser = await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader']})
  const page = await browser.newPage({viewport:{width:1280,height:720},offline})
  const errors = []
  page.on('pageerror', e=>{errors.push(e.message); console.error(e.message)})
  page.on('console', m=>{if(m.type()==='error'){errors.push(m.text().slice(0,320)); console.error(errors.at(-1))}})
  const url = offline ? pathToFileURL('BAGAME.html').href : vite.resolvedUrls.local[0]
  await page.goto(url+'?qa',{waitUntil:'commit'})
  await page.waitForFunction(()=>!!window.demo&&!document.querySelector('#loading'),null,{timeout:95000})
  const snap = name=>page.screenshot({path:out+'/'+name+'.jpg',quality:94})
  const visit = async () => {
    await page.keyboard.press('j')
    const event = page.locator('[data-scene="agua"]')
    await event.scrollIntoViewIfNeeded({timeout:6000})
    await event.click({timeout:4000})
    if (!await page.evaluate(()=>demo.soundState().audible)) await page.locator('#sound').click()
  }
  await visit()
  const speaking = async n=>page.waitForFunction(n=>{
    const o=demo.walkers.find(w=>w.voice==='agua')
    return o?.spoken===n && o.interview && o.interviewTime>0.5
  }, n, {timeout:15000})
  await speaking(1)
  await snap('plaza')
  await page.evaluate(()=>{
    const {x,z}=demo.walkers.find(w=>w.voice==='agua')
    demo.pose(x+0.28,1.68,z-1.18,x,1.49,z,16)
  })
  await page.waitForFunction(()=>demo.walkers.some(w=>w.voice==='agua'&&w.right?.[1]>1.28),null,{timeout:6800})
  await snap('vecino')
  await page.waitForFunction(()=>demo.walkers.some(w=>w.voice==='agua'&&w.asking&&w.interviewTime>6),null,{timeout:6200})
  await page.waitForFunction(()=>demo.walkers.some(w=>w.voice==='agua'&&w.talk>0.05&&w.interviewTime>6.7),null,{timeout:3000})
  await page.waitForFunction(()=>demo.walkers.some(w=>w.voice==='agua'&&!w.interview&&!w.right),null,{timeout:4000})
  assert.equal(await page.evaluate(()=>demo.walkers.find(w=>w.voice==='agua').spoken),1)
  await visit()
  await speaking(2)
  await page.evaluate(()=>demo.go(0))
  await page.waitForFunction(()=>demo.walkers.every(w=>!w.interview),null,{timeout:3000})
  assert.deepEqual(errors,[])
  console.log('OK · entrevista, movimiento, pregunta del cronista, remate, reinicio desde J y salida · '+(offline?'archivo':'web'))
} finally {
  await browser?.close()
  await vite?.close()
}
