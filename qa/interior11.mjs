import { traslado } from './traslado.mjs'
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
  const page = await browser.newPage({ viewport: { width: 1080, height: 608 } })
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
  url += (url.includes('?') ? '&' : '?') + 'qa'
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 90000 })
  console.log('Escena lista')

  const wait = async (fn) => page.waitForFunction(fn, null, { timeout: 48000 })
  const key = (k) => page.keyboard.press(k)

  const shot = async (n) => {
    await page.waitForTimeout(170)
    await page.screenshot({ path: 'qa/auto11-' + tag + '-' + n + '.jpg', quality: 94 })
    console.log(n)
  }
  await wait(() => demo.state.time > 0.5)
  await key('Tab')
  await wait(() => demo.state.mode === 'equipo')
  await shot('selector')
  for (let i = 1; i < 4; i++) {
    await key(String(i))
    await page.waitForFunction((i) => demo.pulso.sim.lower === 0 && demo.pulso.sim.slot === i - 1, i)
    await shot('equipo' + i)
    await page.mouse.down({ button: 'right' })
    await wait(() => demo.pulso.sim.aim === 1)
    await shot('mira' + i)
    await page.mouse.up({ button: 'right' })
  }
  await key('q')
  await traslado(page, 9)
  await key('e')
  await wait(() => demo.p.drive && !demo.p.change)
  await key('c')
  await page.evaluate(() => {
    Object.assign(demo.state, { hour: 14, sky: 0, rain: 0, auto: false })
    demo.p.a = demo.p.car.a
  })
  await shot('manejo')
  await page.evaluate(() => {
    const { p } = demo
    window.testCar = p.car
    p.drive = false
    p.car = null
    Object.assign(testCar, { driven: false, remote: true, driver: 8, speed: 0 })
  })
  for (const seat of [0, 1, 2]) {
    await page.evaluate((seat) => {
      const { p } = demo,
        car = testCar
      p.shared = { car, uid: 'prueba', seat, model: 3, bus: false }
      p.guests = [
        [-0.38, 0.06],
        [-0.38, -1.105],
        [0.38, -1.105],
      ]
        .map(([a, b], i) => ({
          x: car.x + a * Math.cos(car.a) + b * Math.sin(car.a),
          z: car.z - a * Math.sin(car.a) + b * Math.cos(car.a),
          id: [2, 6, 11][i],
          a: car.a,
          seat: 1,
          scale: 0.97,
          left: [0.142, 0.958, 0.226],
          right: [-0.153, 0.958, 0.238],
        }))
        .filter((q, i) => i !== seat)
      Object.assign(p, { a: car.a, x: car.x, z: car.z })
    }, seat)
    for (const [id, look, pitch] of [
      ['frente', 0, -0.095],
      ['atras', Math.PI, -0.12],
      ['oblicua', 2.4, -0.27],
      ['izq', 1.57, -0.14],
      ['der', -1.57, -0.14],
    ]) {
      await page.evaluate(([look, pitch]) => Object.assign(demo.p, { look, pitch }), [look, pitch])
      await shot(seat + '-' + id)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await vite?.close()
}
