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
  const page = await browser.newPage({ viewport: { width: 1800, height: 960 } })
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

  await key('x')
  // A temporary test arrangement in the plaza. All cars retain their in-game
  // scale, tyre size and paint. No changes to the normal starting positions.
  for (const [name, angle, hour, rain] of [
    ['tres', -0.56, 17.65, 0],
    ['noche', -0.42, 19.48, 1],
    ['atras', Math.PI + 0.44, 16.8, 0],
  ]) {
    const result = await page.evaluate(
      ([angle, hour, rain]) => {
        demo.pose(0, 1.71, -30.1, 0, 1.23, -23, hour, rain)
        demo.state.quality = '1'
        window.dispatchEvent(new Event('resize'))
        return [27, 28, 29].map((id, i) => {
          const o = demo.vehicles.find((v) => v.id === id && v.parked)
          Object.assign(o, { x: (1 - i) * 3.69, z: -23.9, a: Math.PI + angle })
          return [o.id, o.x, o.z]
        })
      },
      [angle, hour, rain],
    )
    console.log(name, result)
    await snap('comparativa-' + name, 480)
  }

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
