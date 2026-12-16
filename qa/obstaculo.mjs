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

  let report = await page.evaluate(
    (time) => {
      const { vehicles, p, routes, moveTraffic } = demo
      const car = vehicles.find((b) => b.parked)
      // Player has left a vehicle alongside a stopped bus at the centre of Corrientes.
      Object.assign(car, { x: 30, z: -9, a: 1.5, occupied: false, parked: true })
      const v = vehicles.filter((o) => o.bus),
        total = Array(14).fill(0),
        windows = [],
        stalls = [],
        idle = new Map()
      Object.assign(p, { x: 9, z: -81, drive: false })
      const flows = Array(14).fill(0)
      for (let i = 0; i < time * 20; i++) {
        const cars = routes.slice(0, 14).map((r) => r.cars.map((o) => o.t))
        moveTraffic(0.05, 4 + 0.05 * i, p)
        for (let j = 0; j < 14; j++) {
          const r = routes[j]
          for (let k = 0; k < r.cars.length; k++) {
            const o = r.cars[k],
              old = cars[j][k]
            let prev = r.at(old)
            if (
              j === 10 || j === 11
                ? o.x > 78 && prev[0] <= 78
                : Math.abs(o.z) > 55 && Math.abs(prev[1]) <= 55
            ) {
              total[j]++
              flows[j]++
            }
            const delay = o.speed < 0.1 ? (idle.get(o) || 0) + 1 : 0
            idle.set(o, delay)
            if (delay === 600 && stalls.length < 22)
              stalls.push([Math.round(i / 20), j, o.id, Math.round(o.x), Math.round(o.z)])
          }
        }
        if ((i + 1) % 1200 === 0) {
          windows.push([
            flows.slice(0, 10).reduce((a, b) => a + b, 0),
            flows[10] + flows[11],
            flows[12],
            flows[13],
          ])
          flows.fill(0)
        }
      }
      return {
        windows,
        total,
        stalls,
        buses: v.map((o) => [o.x | 0, o.z | 0, o.speed | 0]),
        stops: routes.slice(10, 14).map((r) => r.stops.map((z) => r.at(z).slice(0, 2).map(Math.round))),
      }
    },
    Number(process.argv[2] || 180),
  )
  console.log(JSON.stringify(report))
  fs.writeFileSync('qa/' + (process.argv[3] || 'bloqueo') + '.json', JSON.stringify(report, null, 2))

  if (errors.length || report.stalls.length || report.windows.some((row) => row.includes(0)))
    process.exitCode = 1
} finally {
  await browser.close()
}
