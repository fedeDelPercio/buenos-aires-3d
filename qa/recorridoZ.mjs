import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const extra = process.argv.includes('--extremos')
const base = process.env.BA_SITE || pathToFileURL('Buenos Aires.html').href
const p = await browser.newPage({ viewport: { width: 1440, height: 810 } })
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-300))
})
const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 105000 })
const shot = async (name) =>
  p.screenshot({ path: 'qa/recorrido-z-' + (extra ? 'extremos-' : '') + name + '.jpg', quality: 94 })
try {
  await p.goto(base + '?qa&zombis', { waitUntil: 'commit', timeout: 95000 })
  await wait(() => window.demo?.pulso && demo.state.mode === 'brote')
  await p.click('[data-level="2"]')
  await p.click('#z-start')
  const id = await p.evaluate(() => {
    const { p, vehicles, state, pulso } = demo
    const car = vehicles.find((o) => o.netId === 9701)
    Object.assign(p, { x: car.x + 1.85, z: car.z, a: car.a - Math.PI / 2, pitch: -0.2 })
    Object.assign(state, { hour: 15, sky: 0, auto: false })
    return pulso.z.status.mission
  })
  await wait(() => demo.nearest(demo.p)?.netId === 9701)
  await p.keyboard.press('e')
  await wait(() => demo.p.drive)
  // Start just before one of the two extensions on the same east-west avenue.
  // After this one setup, let the regular driving & horde physics run.
  const start = await p.evaluate(
    (x) => {
      const { p, state } = demo
      for (const v of [p, p.car]) Object.assign(v, { x, z: -0.33, a: -Math.PI / 2, speed: 0 })
      return state.time
    },
    extra ? -1007 : -557,
  )
  await p.keyboard.down('w')
  await wait(([t, x]) => demo.p.x < x || demo.state.time - t > 8, [start, extra ? -1080 : -625])
  await shot('empalme')
  await wait(([t, x]) => demo.p.x < x || demo.state.time - t > 16, [start, extra ? -1255 : -797])
  await p.keyboard.up('w')
  await p.keyboard.down('Space')
  await wait(() => !demo.p.speed)
  await p.keyboard.up('Space')
  const trip = await p.evaluate((t) => {
    const { p, state, pulso } = demo
    const { stage, mission, carHP } = pulso.z.status
    return {
      x: p.x,
      z: p.z,
      t: state.time - t,
      stage,
      mission,
      carHP,
      fps: Math.round(state.fps),
      near: pulso.z.list.filter((o) => Math.hypot(p.x - o.x, p.z - o.z) < 55).length,
    }
  }, start)
  console.log('Trayecto', trip)
  await shot('barrio')
  assert.equal(trip.mission, id)
  assert.equal(trip.stage, 'fight')
  assert(trip.t >= 7 && trip.x < (extra ? -1220 : -755) && trip.near > 0)
  await p.evaluate(() => Object.assign(demo.state, { sky: 1, rain: 1, hour: 22, auto: false }))
  await p.keyboard.press('c')
  await wait(() => demo.camera.position.y < 1.8)
  await p.waitForTimeout(900)
  await shot('lluvia')
  await p.keyboard.press('e')
  await wait(() => !demo.p.drive && !demo.p.change)
  await p.keyboard.press('m')
  await p.click('[data-cat="barrios"]')
  await p
    .locator('#dest [data-to]:visible')
    .filter({ hasText: extra ? 'Paseo del Faro' : 'Distrito del Río' })
    .click()
  await wait((x) => demo.p.x > x, extra ? 1300 : 865)
  await p.waitForTimeout(600)
  await shot('rio')
  await p.keyboard.press('q')
  await wait(() => !demo.pulso.active)
  assert.deepEqual(errors, [])
  console.log('OK recorrido continuo, persecución en vehículo y salida en barrio nuevo')
} finally {
  await browser.close()
}
