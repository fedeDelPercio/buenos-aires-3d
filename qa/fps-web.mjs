import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const tag = process.argv[2] || 'v9'
const errors = []
let vite
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-460))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = process.argv[3] || pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  if (url === 'vite') {
    const { createServer } = await import('vite')
    vite = await createServer({ server: { host: '127.0.0.1', port: 5251, hmr: false, watch: null } })
    await vite.listen()
    url = vite.resolvedUrls.local[0] + '?qa'
  }
  url += (url.includes('?') ? '&' : '?') + 'qa&fps'
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 90000 })
  console.log('Escena lista')

  const wait = async (fn) => page.waitForFunction(fn, null, { timeout: 48000 })
  const key = (k) => page.keyboard.press(k)
  const shot = async (n) => {
    await page.screenshot({ path: 'qa/fps-' + tag + '-' + n + '.jpg', quality: 94, timeout: 26000 })
    console.log(
      n,
      await page.evaluate(() => [
        demo.pulso.status.stage,
        demo.pulso.sim.slot,
        demo.pulso.sim.left,
        Math.round(demo.camera.fov),
        Math.round(demo.state.fps),
      ]),
    )
  }
  await wait(() => demo.pulso.sim.lower === 0)
  await shot('libre')
  await page.mouse.move(640, 360)
  for (let i = 0; i < 3; i++) {
    if (i === 1) {
      await key('2')
      await page.evaluate(() => Object.assign(demo.state, { hour: 12, rain: 0, sky: 0, auto: false }))
    }
    if (i === 2) {
      await key('3')
      await page.evaluate(() => Object.assign(demo.state, { hour: 19.65, rain: 0.88, sky: 1, auto: false }))
    }
    await page.waitForFunction((i) => demo.pulso.sim.slot === i && demo.pulso.sim.lower === 0, i)
    if (i) await shot('base' + i)
    await page.evaluate(() => Object.assign(demo.p, { a: -0.099, pitch: 0.14 }))
    await page.mouse.down({ button: 'right' })
    await wait(() => demo.pulso.sim.aim === 1)
    await shot('mira' + i)
    await page.mouse.click(640, 360)
    await wait(() => demo.pulso.sim.left < demo.pulso.sim.gun.max)
    await page.mouse.up({ button: 'right' })
    await key('r')
    await wait(() => demo.pulso.sim.reload > 0.14)
    await shot('recarga' + i)
    await wait(() => demo.pulso.sim.reload === -1 && demo.pulso.sim.left === demo.pulso.sim.gun.max)
  }
  await page.evaluate(() => {
    Object.assign(demo.state, { hour: 16, rain: 0, sky: 0, auto: false })
  })
  await key('1')
  await wait(() => demo.pulso.sim.slot === 0)
  await key('f')
  await wait(() => demo.pulso.swarm.remaining === 3)
  await shot('oleada')
  await page.mouse.down()
  await wait(() => demo.pulso.sim.sequence >= 6)
  await shot('accion')
  await page.mouse.up()
  await key('q')
  await wait(() => !demo.pulso.active)
  await shot('guardado')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await vite?.close()
}
