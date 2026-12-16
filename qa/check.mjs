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
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 400))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 20000 })
  let snap = async (name) => {
    await page.waitForTimeout(400)
    await page.screenshot({ path: 'qa/qa-' + name + '.jpg', quality: 92 })
  }
  let key = (k) => page.keyboard.press(k)
  let hold = async (k, t) => {
    await page.keyboard.down(k)
    await page.waitForTimeout(t)
    await page.keyboard.up(k)
  }
  let check = async (name) =>
    console.log(
      name,
      await page.evaluate(() => {
        let { state, p, renderer } = window.demo
        return [
          p.x,
          p.z,
          p.y,
          p.ride,
          p.drive,
          p.speed,
          state.fps,
          state.scale,
          state.rain,
          renderer.info.render.calls,
          renderer.info.render.triangles,
        ].map((v) => (typeof v === 'number' ? +v.toFixed(2) : v))
      }),
    )
  await snap('inicio')
  await key('m')
  await snap('mapa')
  await page.locator('[data-to="2"]').click()
  await snap('guerrin')
  await hold('w', 2840)
  await check('salon')
  await snap('adentro')
  await traslado(page, 2)
  await snap('puerta')
  const walkUntil = async (fn) => {
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(fn, null, { timeout: 25000 })
    } finally {
      await page.keyboard.up('w')
    }
  }
  await walkUntil(() => demo.p.ride === 'steps' && demo.p.x > 0.58)
  await key('e')
  await page.waitForTimeout(1900)
  await snap('ascensor')
  await key('e')
  await page.waitForFunction(() => demo.p.ride === 'spiral')
  await walkUntil(() => demo.p.y > 58)
  await snap('caracol')
  await walkUntil(() => demo.p.ride === 'top')
  await snap('vista')
  await key('e')
  await page.keyboard.down('Shift')
  await walkUntil(() => demo.p.ride === 'return')
  await page.keyboard.up('Shift')
  await key('e')
  await page.waitForFunction(() => demo.p.ride === 'steps')
  await walkUntil(() => !demo.p.ride)
  await check('plaza')
  await traslado(page, 5)
  await key('e')
  await page.waitForFunction(() => demo.p.drive)
  await hold('w', 2200)
  await snap('manejar')
  await check('manejar')
  await hold('Space', 1020)
  await key('e')
  await page.waitForFunction(() => !demo.p.drive)
  await traslado(page, 1)
  await key('t')
  await snap('clima')
  await page.locator('[data-hour="22"]').click()
  await page.locator('[data-sky="1"]').click()
  await key('Escape')
  await page.waitForTimeout(3000)
  await snap('lluvia')
  await check('lluvia')
  for (let [name, args] of Object.entries({
    peaton: [-90, 1.7, 6.54, 0, 15, 0, 22, 1],
    mcd: [61, 1.72, 7, 76, 4, 16, 18.57],
    taxi: [-34, 1.71, 83, 0, 23, 0, 18.5],
    corrientes: [-292, 1.72, 6, -383, 3, 6, 18.89],
    sol: [4, 1.71, -74, 0, 24, 0, 17],
    pizza: [-402, 1.7, 0.28, -402, 2.44, 12, 20, 1],
  })) {
    await page.evaluate((a) => demo.pose(...a), args)
    await snap(name)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await traslado(page, 1)
  await snap('movil')
  console.log('errores', errors)
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
