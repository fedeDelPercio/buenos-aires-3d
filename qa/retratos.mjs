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
  await page.evaluate(() => document.querySelector('#sound').click())
  for (const [n, x, z, y] of [
    ['parada', -4.16, 175.66, 2.12],
    ['julio', -405.3, 10.12, 1.71],
  ]) {
    for (const [k, a] of [
      ['frente', 0],
      ['tres', 0.85],
      ['lado', 1.51],
      ['atras', 2.37],
    ]) {
      await page.evaluate(
        ([x, z, y, a, n]) => {
          const o = demo.walkers.find((v) => v.voice === n),
            b = o.home[2] + a
          demo.pose(x + 0.91 * Math.sin(b), y, z + 0.91 * Math.cos(b), x, y - 0.125, z, 16)
        },
        [x, z, y, a, n],
      )
      await snap('v5-' + n + k, 255)
    }
  }

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
