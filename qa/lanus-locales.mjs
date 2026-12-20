import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const out='backups/lanus-locales-qa'
await mkdir(out,{recursive:true})
const vite=await createServer({server:{host:'127.0.0.1',port:5391,strictPort:true,hmr:false,watch:null}})
let browser
try {
  await vite.listen()
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1140,height:650}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,400))})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,400));console.error(errors.at(-1))}})
  await page.goto(vite.resolvedUrls.local[0]+'?qa&liviano',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.demo&&!document.querySelector('#loading'),null,{timeout:155000})
  const col=()=>page.evaluate(()=>demo.state.wallet.balance)
  const press=k=>page.keyboard.press(k)
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:92})
  const wait=(fn,arg,time=15000)=>page.waitForFunction(fn,arg,{timeout:time})
  const walk=async(key,fn)=>{
    await page.keyboard.down(key)
    try {await wait(fn)} finally {await page.keyboard.up(key)}
  }
  await press('m')
  await page.locator('#z-travel').click()
  for(const [name,key,cost,kind] of [
    [/Las Palmas/,'palmas',3800,'pizza'],
    [/McDonald’s · Lanús Este/,'mc-este',5500,'burger'],
    [/McDonald’s · Lanús Oeste/,'mc-oeste',5500,'burger'],
  ]){
    await press('m')
    const pin=page.locator('#dest').getByRole('button',{name})
    assert.equal(await pin.count(),1)
    await pin.click()
    await wait(()=>demo.shops.prompt().startsWith('Entrar'))
    await shot(key+'-frente')
    const prev=await col()
    await press('e')
    await wait(()=>demo.shops.inside)
    await walk('w',()=>demo.shops.prompt().startsWith('Comprar'))
    await press('e')
    await wait(k=>demo.hands.ready()&&demo.hands.status.held===k,kind)
    assert.equal(await col(),prev-cost)
    assert.equal(await page.evaluate(()=>demo.p.x<-2100&&demo.p.x>-2250),true)
    await shot(key+'-pedido')
    await press('Space')
    await wait(()=>!demo.hands.carrying)
    assert.equal(await col(),prev-cost)
    await walk('s',()=>demo.shops.prompt()==='Salir a la calle')
    await press('e')
    await wait(()=>!demo.shops.inside&&demo.p.z>3200)
    console.log('OK · '+key+' entrar, pagar, consumir y salir')
  }
  for(const name of ['aguante-lanu','alto-guiso']){
    await press('j')
    await page.locator('[data-scene="'+name+'"]').click()
    if(!await page.evaluate(()=>demo.soundState().audible))await page.locator('#sound').click()
    await wait(id=>demo.walkers.find(o=>o.voice===id)?.spoken>0,name)
    assert.equal(await page.evaluate(id=>demo.walkers.filter(o=>o.voice===id).length,name),1)
    await shot(name)
    console.log('OK · '+name+' reproduce al acercarse')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await vite.close()
}
