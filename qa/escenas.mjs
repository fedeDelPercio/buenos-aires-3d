import { traslado } from './traslado.mjs'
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

  await traslado(page, 3)
  await page.keyboard.press('w')
  const pose = async (...args) => page.evaluate((a) => demo.pose(...a), args)
  await pose(-401.8, 1.69, 28.8, -401.86, 1.68, 31.4)
  await snap('fuego')
  await snap('fuego2', 590)
  await pose(-402, 1.59, 17.4, -397.7, 1.9, 17.48)
  await snap('horno')
  await pose(-403.6, 1.55, 8.17, -405.3, 1.29, 10.12)
  await snap('julio', 750)
  await key('x')
  await pose(-404.53, 1.63, 9.31, -405.3, 1.47, 10.12)
  await snap('julio-cerca', 420)
  await key('x')
  await pose(-402, 1.5, 9.49, -398.6, 1.1, 11.2)
  await snap('fila')
  await pose(-4.13, 2, 173.42, -4.16, 1.66, 175.66)
  await snap('parada', 650)
  await key('x')
  await pose(-4.12, 2.06, 174.54, -4.16, 1.85, 175.66)
  await snap('parada-cerca', 425)
  if (!(await page.evaluate(() => demo.walkers.filter((o) => o.voice).every((o) => o.spoken === 1))))
    throw Error('Activaciones incorrectas')
  console.log(await page.evaluate(() => demo.walkers.filter((o) => o.voice)))
  await log()

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
