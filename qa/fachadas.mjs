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
  const page = await browser.newPage({ viewport: { width: 1360, height: 765 } })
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
  const shots = {
    vista: [9, 1.71, -81, 0, 22, 0, 18.46],
    cortina: [-43, 1.71, -4, -70, 10, -26, 16.7],
    calle: [-92, 1.71, 7.5, -180, 6, -10, 16.8],
    broadway: [-162, 1.71, 5, -172, 6, -13.2, 18.93],
    teatros: [-284, 1.71, 7.2, -308, 6, -13, 20.22],
    cruce: [-323, 1.71, 7.4, -294, 4, 13, 17.4],
    locales: [-228, 1.71, 8, -253, 3, 13, 16],
    guerrin: [-402, 1.71, 0.15, -402, 4, 12, 18.55],
    apolo: [-407, 1.71, 6, -423, 4, 12, 20.5],
    inmortales: [-402, 1.7, 1.2, -403, 4, -13, 17],
    mcd: [61, 1.71, 5, 77, 6, 17, 17.5],
    lavalle: [-185, 1.71, -125, -265, 8, -125, 13.6],
    av: [-45, 1.7, 70, 47, 13, -10, 17.5],
    noche: [-166, 1.73, 6.8, -197, 5, -9, 22, 1],
    calle2: [-276, 1.71, -9, -30, 5, 0, 21.5, 1],
    colon: [-36, 1.7, -266, -68, 10, -303, 16.22],
    cielo: [9, 1.72, -81, 9, 65, -45, 15, 1],
    lluvia: [-101, 1.71, 7, -173, 6, -10, 16, 1],
    lluvia2: [-15, 1.71, -60, 0, 22, 0, 18, 1],
  }
  const part = process.argv.slice(3)
  for (const [name, args] of Object.entries(shots)) {
    if (part.length && !part.includes(name)) continue
    await page.evaluate((a) => {
      demo.pose(...a)
      demo.state.quality = '1'
      window.dispatchEvent(new Event('resize'))
    }, args)
    await page.waitForTimeout(300)
    await page.screenshot({
      path: 'qa/v4-' + (process.argv[2] || 'fin') + '-' + name + '.jpg',
      quality: 94,
    })
  }
  await log()

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
