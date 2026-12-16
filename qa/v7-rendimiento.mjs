import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.log(e.text().slice(0, 300))
    }
  })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL('Buenos Aires.html').href + '?qa')
  await page.waitForFunction(() => window.demo != null)
  const report = {
    device: await page.evaluate(() => {
      let gl = document.querySelector('#view').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
    size: page.viewportSize(),
    errors,
    results: [],
  }
  const shot = async (n) => {
    await page.waitForTimeout(320)
    await page.screenshot({ path: 'qa/qa-final-' + n + '.jpg', quality: 93 })
  }
  const sample = async (name) => {
    let r = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let steps = [],
            start = performance.now(),
            last = start
          function loop(now) {
            if (now > last) steps.push(now - last)
            last = now
            if (now - start < 4200) return requestAnimationFrame(loop)
            steps.sort((a, b) => a - b)
            resolve({
              frames: steps.length,
              avgFPS: +((1000 * steps.length) / (now - start)).toFixed(1),
              longest: Number(steps.at(-1).toFixed(1)),p95ms: +steps[Math.floor(steps.length * 0.95)].toFixed(2),
              scale: demo.state.scale,
              draws: demo.renderer.info.render.calls,
              triangles: demo.renderer.info.render.triangles,
            })
          }
          requestAnimationFrame(loop)
        }),
    )
    report.results.push({ name, ...r })
    console.log(name, r)
  }
  let key = (k) => page.keyboard.press(k)

  await key("j")
  await page.locator('[data-scene="perros"]').click()
  await page.waitForTimeout(1450)
  await key('p')
  let pausedTime=await page.evaluate(()=>demo.state.time)
  await page.waitForTimeout(740)
  if(await page.evaluate(()=>demo.state.time)!==pausedTime) throw Error('No se pausó')
  await key('p')
  await page.waitForFunction(t=>demo.state.time>t+.21,pausedTime)
  report.pause=true
  const all=await page.locator("[data-scene]").evaluateAll(list=>list.map(v=>v.dataset.scene))
  report.memory=[]
  for(let i=0;i<3;i++){
    for(const name of all){
       await page.evaluate(name=>demo.visitEvent(name),name)
       await page.waitForTimeout(126)
    }
    await key('1')
    await page.waitForTimeout(450)
    report.memory.push(await page.evaluate(()=>({...demo.renderer.info.memory,actors:demo.walkers.length,vehicles:demo.vehicles.length})))
  }
  console.log('Memoria después de cada vuelta',report.memory)
  await page.evaluate(()=>{Object.assign(demo.state,{hour:22,auto:false,sky:1,rain:1})})
  await key('8');await key('e')
  await page.waitForFunction(()=>!!demo.p.transit)
  await page.waitForTimeout(800)
  await key("e")
  await page.waitForFunction(()=>demo.p.bus)
  await sample('chofer noche lluviosa, entrada')
  await sample('chofer noche lluviosa, estabilizado')
  await page.keyboard.down('w')
  await sample('chofer noche lluviosa, en marcha')
  await page.keyboard.up('w')
  fs.writeFileSync('qa/v7-rendimiento.json', JSON.stringify(report, null, 2))
  if(errors.length)process.exitCode=1
}finally{await browser.close()}

