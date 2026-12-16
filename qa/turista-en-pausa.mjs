import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  const live = process.argv[2]
  const url = live || pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  const response=await page.goto(url, { waitUntil: 'domcontentloaded',timeout:96000 })
  assert(response.ok())
  await page.waitForFunction(() => !document.querySelector('#loading') && document.querySelector('#where')?.textContent, null, { timeout: 100000 })

  let snap=async(name,t=150)=>{await page.waitForTimeout(t);await page.screenshot({path:'qa/rev-'+name+'.jpg',quality:92})}
  let key=k=>page.keyboard.press(k)

  const tag = live ? 'publico' : 'local'
  if(!live){
    assert(await page.evaluate(()=>!!window.demo))
    const sites=await page.evaluate(()=>demo.festival.sites.map(s=>s.key))
    assert(!sites.includes('turista'))
    assert(sites.includes('medias'))
    const before=await page.evaluate(()=>{
      demo.pose(4,1.715,-65,5,1.4,-61,11)
      return demo.state.time
    })
    await page.waitForFunction(t=>demo.state.time>t+8,before,{timeout:35000})
    assert(!/Señalar el Obelisco|queda el Obelisco|Ya di tres vueltas/i.test(await page.locator('#hud').innerText()))
    await snap('jardin-ba-'+tag)
    console.log('Jardín BA sin la escena, su diálogo ni su acción OK')
  }
  await key('j')
  const ids=await page.locator('[data-scene]').evaluateAll(els=>els.map(e=>e.dataset.scene))
  assert.equal(ids.length,18)
  assert.equal(new Set(ids).size,18)
  assert(!ids.includes('turista'))
  assert(ids.includes('medias')&&ids.includes('foto')&&ids.includes('cafe')&&ids.includes('ayuda'))
  console.log(tag,ids.join(' '))
  await snap('agenda-'+tag)
  await page.locator('[data-scene="medias"]').click()
  await page.locator('#eventUse').filter({hasText:'Ver las medias'}).waitFor({timeout:13000})
  await key('f')
  await snap('medias-'+tag,380)
  console.log("Vendedor de medias y F OK")
  assert.deepEqual(errors,[])

  if(errors.length)process.exitCode=1
}finally{await browser.close()}
