import { traslado } from './traslado.mjs'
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
              p95ms: +steps[Math.floor(steps.length * 0.95)].toFixed(2),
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
  await shot('plaza')
  await sample('atardecer')
  await traslado(page, 5)
  await key('e')
  await page.waitForFunction(() => demo.p.drive)
  await page.keyboard.down('w')
  await page.waitForTimeout(1400)
  await page.keyboard.up('w')
  await shot('cronos')
  await key('c')
  await shot('volante')
  await sample('desde el volante')
  await key('c')
  await sample('manejo')
  await page.evaluate(() => demo.pose(-244, 1.67, 4.2, -248, 0.78, 1.7, 15))
  await shot('peugeot')
  await key('x')
  for (let [name, args] of Object.entries({
    colon: [-49, 1.71, -254, -64, 9, -302, 16.4],
    teatros: [-283, 1.72, 9.5, -341, 3, 0, 18.91],
    pizzeria: [-401.4, 1.72, 1, -402, 2.7, 12, 18.96],
    mcd: [62.5, 1.7, 7, 76, 4.5, 16, 18.4],
    plazaSur: [-24, 1.71, 84, 3, 26, 0, 16.85],
    luces: [-86, 1.72, 5.9, 0, 13.2, 0, 22, 1],
  })) {
    await page.evaluate((a) => demo.pose(...a), args)
    await shot(name)
  }
  await sample('noche y lluvia')
  await traslado(page, 8)
  await key('e')
  await page.waitForFunction(() => demo.p.transit)
  await shot('salon-lluvia')
  await sample('pasajero con lluvia')
  await key('e')
  await page.waitForFunction(() => demo.p.bus)
  await shot('chofer-lluvia')
  await sample('chofer con lluvia')
  await key('r')
  await page.evaluate(() => {
    demo.state.hour = 15.2
  })
  await page.waitForTimeout(2900)
  await shot('chofer')
  await sample('chofer de día')
  await key('c')
  await shot('linea100')
  await sample('colectivo exterior')
  fs.writeFileSync('qa/mediciones.json', JSON.stringify(report, null, 2))
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
