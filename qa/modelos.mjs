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
  let pose = async (id, x, y, z, zoom = 1, h = 14) =>
    page.evaluate(
      ([id, x, y, z, k, h]) => {
        const o = demo.vehicles.find((o) => o.parked)
        Object.assign(o, {
          x: 1,
          z: -23,
          a: 0,
          id,
          people: [],
          driver: 6,
          bus: id > 14 && id < 27,
          south: false,
        })
        demo.pose(1 + x * k, y, -23 + z * k, 1, k * 0.794, -23, h, 0)
      },
      [id, x, y, z, zoom, h],
    )
  for (let i of [27, 28, 29, 0, 2, 1, 12]) {
    await pose(i, -3.71, 1.57, -3.01)
    await snap('perfil' + i)
    await pose(i, 2.72, 1.32, 3.66)
    await snap('frente' + i)
    await pose(i, 0.27, 1.2, 3.965)
    await snap('cara' + i)
  }
  for (let i of [25, 18, 16]) {
    await pose(i, -2.19, 2.04, 4.14, 2)
    await snap('bondi' + i)
    if (i === 25) {
      await pose(i, 0, 1.51, 4.81, 2)
      await snap('dota')
      await pose(i, -3.58, 2, -2.91, 2)
      await snap('atras')
    }
  }
  await log()

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
