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
  for (const [name, a] of Object.entries({
    cielo: [9, 1.72, -81, 9, 65, -45, 15, 0],
    tormenta: [9, 1.72, -81, 9, 65, -45, 15, 1],
    corolla: [29.386, 1.72, 175.08, 27.716, 0.91, 175.5, 16],
    estacionados: [31.6, 1.72, 164, 27.7, 1.3, 177, 16],
    fila: [31, 1.72, 190, 27.7, 1, 173, 17.4],
    frente: [29.4, 1.72, 181, 27.5, 0.94, 186, 16],
    cola: [29.4, 1.72, 190.35, 27.5, 0.94, 186, 16],
    corrientes: [-186, 1.71, 7, -154, 3, -12, 19.18],
    guarda: [19, 1.71, -61, 42, 3, -24, 16],
  })) {
    await page.evaluate((a) => demo.pose(...a), a)
    await snap('v4-' + (process.argv[2] || 'final') + '-' + name, 310)
  }

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
