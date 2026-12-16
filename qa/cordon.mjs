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

  console.log(
    JSON.stringify(
      await page.evaluate(() => {
        const { vehicles, collide, bodyGap, overlap, routes, closest, walkers } = demo
        const data = []
        for (let z = 145; z < 235; z++) {
          const row = []
          for (let x = 26; x < 32.1; x += 0.5) {
            let blocked = false
            for (let u = -3; u <= 4; u += 0.5) {
              const [X, Z] = collide(x, z + u, 1.04)
              if (Math.hypot(x - X, z + u - Z) > 0.001) blocked = true
            }
            row.push(blocked ? 'X' : '.')
          }
          if (data.at(-1)?.[1] !== row.join('')) data.push([z, row.join('')])
        }
        return [
          data,
          vehicles
            .filter((o) => o.parked)
            .map((o) => [o.id, o.x, o.z, vehicles.filter((b) => b !== o && overlap(o, b) > -0.1).length]),
          [150, 170, 190, 210].map((z) =>
            routes
              .filter((r) => !r.east)
              .map((r) => {
                let x = 1000,
                  d = 1000
                for (let t = 0; t < r.len; t += 1) {
                  let [u, v] = r.at(t)
                  if (Math.abs(v - z) < d) {
                    d = Math.abs(v - z)
                    x = u
                  }
                }
                return +x.toFixed(2)
              })
              .filter((x) => x > 0),
          ),
        ]
      }),
    ),
  )

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
