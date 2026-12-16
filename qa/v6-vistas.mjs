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

  const label = process.argv[2] || 'final'
  await key('8')
  await key('e')
  await key('e')
  await page.waitForFunction(() => demo.p.bus)
  await page.waitForTimeout(1800)
  await key('x')
  await key('p')
  for (const [tag, deg] of [
    ['frente', 0],
    ['derecha', 90],
    ['tres', 136],
    ['fondo', 180],
    ['izq', -154],
  ]) {
    await page.evaluate((deg) => {
      demo.p.look = (-Math.PI * deg) / 180
      demo.p.pitch = 0
    }, deg)
    await snap('v6-' + label + '-' + tag, 380)
  }
  await key('p')
  await key('x')
  await key('e')
  await page.waitForFunction(() => !!demo.p.transit)
  await page.evaluate(() => {
    demo.p.transit.z = 1.57
    demo.p.a = demo.p.transit.o.a
  })
  await snap('v6-' + label + '-pasajero')
  await log()

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
