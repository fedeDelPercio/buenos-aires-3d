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

  await key('x')
  await page.evaluate(() => {
    const { scene } = demo
    for (const m of scene.children) {
      const defines = m.material?.defines || {}
      if (defines.BUMPER || defines.FOCUS || defines.FLOTA) m.layers.disable(1)
      if (defines.MOBILE || defines.WINDOWS) {
        const c = m.geometry.attributes.tint || m.geometry.attributes.color
        if (!c) continue
        for (let j = 0; j < c.count; j++) if (c.getW(j) === 7) c.setXYZ(j, 0.64, 0.66, 0.69)
        c.needsUpdate = true
        m.setColorAt = () => {}
        if (m.instanceColor) {
          m.instanceColor.array.fill(1)
          m.instanceColor.needsUpdate = true
        }
      }
    }
  })
  for (const id of [0, 2, 1, 27, 28, 29]) {
    await page.evaluate((id) => {
      const o = demo.vehicles.find((v) => v.parked)
      Object.assign(o, { id, x: 1, z: -23, a: 0, occupied: false })
      demo.pose(3.97, 1.71, -19.21, 1, 0.78, -23, 15)
    }, id)
    await snap('sintexturas' + id, 320)
  }

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
