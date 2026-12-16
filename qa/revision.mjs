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

  await log()
  await key('5')
  await snap('auto')
  await log()
  await key('e')
  await snap('door', 570)
  await log()
  await snap('subir', 950)
  await log()
  await snap('manejo', 1420)
  await log()
  await key('c')
  await snap('volante')
  await key('c')
  await page.keyboard.down('w')
  await page.waitForTimeout(2400)
  await page.keyboard.up('w')
  await log()
  await page.keyboard.down('Space')
  await page.waitForTimeout(1030)
  await page.keyboard.up('Space')
  await key('e')
  await snap('bajar', 740)
  await log()
  await key('1')
  await key('x')
  for (const [n, args] of Object.entries({
    plaza: [-191, 1.71, -135, -262, 6, -176, 16],
    hueco: [-229, 1.71, -137, -255, 3, -126, 17],
    gente: [-401, 1.71, 8.1, -398, 1.3, 11.3, 15],
    bandera: [-3, 1.7, 71, 5, 20, 50, 17],
    luces: [-239, 1.71, 3, -248, 1, 1.7, 22],
    frente: [-244, 1.67, 4.2, -248, 0.78, 1.7, 15],
    perfil: [-248, 1.52, 6.6, -248, 0.76, 1.7, 15],
  })) {
    await page.evaluate((a) => demo.pose(...a), args)
    await snap(n, 320)
  }
  await log()
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
