import { traslado } from './traslado.mjs'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import fs from 'node:fs'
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
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 20000 })

  let snap = async (name, t = 150) => {
    await page.waitForTimeout(t)
    await page.screenshot({ path: 'qa/rev-' + name + '.jpg', quality: 92 })
  }
  let key = (k) => page.keyboard.press(k)
  let log = async () =>
    console.log(
      await page.evaluate(() => {
        const { vehicles, p, state, renderer } = demo
        return [
          p.drive,
          p.change?.t,
          p.id,
          p.x,
          p.z,
          state.fps,
          state.scale,
          renderer.info.render.calls,
          renderer.info.render.triangles,
          document.querySelector('#interact').textContent,
        ]
      }),
    )

  await traslado(page, 5)
  await key('e')
  await page.waitForFunction(() => demo.p.drive)
  await key('x')
  const report = {}
  report.vehicle = await page.evaluate(() => {
    let { p, vehicles, walkers, moveTraffic, advanceCar, state } = demo
    const w = walkers[4]
    Object.assign(p, { x: -270, z: -137.5, a: -Math.PI / 2, speed: 0, look: 1.17 })
    Object.assign(p.car, { x: p.x, z: p.z, a: p.a })
    Object.assign(state, { hour: 15, auto: false })
    Object.assign(w, { x: -274, z: -137.5, home: [-274, -137.5, Math.PI / 2], a: Math.PI / 2 })
    for (let i = 0; i < 30 && !w.fallTime; i++) {
      advanceCar(p, 8, p.a, 1 / 60)
      if (!p.speed) break
    }
    return [p.speed, p.x, w.fallTime, w.walk, p.spin]
  })
  await snap('impacto', 325)
  await snap('caida', 640)
  report.fall = await page.evaluate(() => [
    demo.walkers[4].fall,
    demo.bodyGap(demo.p, demo.walkers[4].x, demo.walkers[4].z),
  ])
  await snap('recuperar', 1820)
  await page.waitForTimeout(2460)
  report.returned = await page.evaluate(() => [
    demo.walkers[4].fall,
    demo.walkers[4].walk,
    demo.walkers[4].x,
  ])
  await traslado(page, 1)
  report.lavalle = await page.evaluate(() => {
    const { collide } = demo
    return [
      [-240.2, -126.1],
      [-255.4, -126.3],
    ].map(([x, z]) => collide(x, z, 0.31))
  })
  report.stopped = await page.evaluate(() => {
    let { p, vehicles, moveTraffic, bodyGap, nearest } = demo
    // Isolate yielding to a pedestrian from yielding to a queue at the next signal.
    // The first vehicle in the array can already be braking behind another one.
    const candidates = () =>
      vehicles.filter(
        (v) =>
          v.east && !v.bus && !v.parked && v.x < -100 && v.x > -535 && Math.abs(v.z) < 9 && v.speed > 5,
      )
    const freeRoad = (v) =>
      Math.min(
        ...vehicles.filter((o) => o !== v && o.x > v.x && Math.abs(o.z - v.z) < 2.55).map((o) => o.x - v.x),
      )
    // Sample up to two complete signal cycles. A single snapshot may have no
    // moving car with a clear 22 m stopping distance while Corrientes is red.
    let b
    for (let tick = 0; tick <= 48 * 30; tick++) {
      if (tick % 6 === 0) {
        b = candidates()
          .filter((v) => freeRoad(v) > 22)
          .sort((a, b) => freeRoad(b) - freeRoad(a))[0]
        if (b) break
      }
      moveTraffic(1 / 30, (demo.state.cycle + tick / 30) % 24, p)
    }
    if (!b) throw Error('No se encontró un tramo libre para probar el frenado ante el jugador.')
    const ox = b.x
    Object.assign(p, { x: b.x + 14, z: b.z, a: -Math.PI / 2, pitch: -0.16 })
    let gap = Infinity
    for (let i = 0; i < 270; i++) {
      moveTraffic(1 / 60, 14, p)
      gap = Math.min(gap, bodyGap(b, p.x, p.z))
    }
    return [ox, b.x, b.speed, gap, nearest(p) === b]
  })
  console.log(report)
  await snap('freno')
  await key('e')
  await snap('calle', 790)
  await page.waitForTimeout(3150)
  await log()
  if (
    report.vehicle[0] !== 0 ||
    report.vehicle[2] !== 0 ||
    report.fall[0] < 0.9 ||
    report.returned[0] > 0.01 ||
    report.stopped[3] < 0.5 ||
    !report.stopped[4]
  )
    process.exitCode = 1
  fs.writeFileSync('qa/fisica.json', JSON.stringify(report, null, 2))
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
