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

  const state = async () =>
    console.log(
      await page.evaluate(() => {
        let { p, liftAction } = demo
        return [p.ride, p.x.toFixed(2), p.z.toFixed(2), p.y.toFixed(2), liftAction(p)]
      }),
    )
  const walk = async (condition) => {
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(condition, null, { timeout: 20000 })
    } finally {
      await page.keyboard.up('w')
    }
  }
  await key('2')
  await snap('entrada')
  await walk(() => demo.p.ride === 'steps')
  await snap('gradas')
  await state()
  await walk(() => demo.p.x > 0.64)
  await state()
  await snap('cabina')
  await key('e')
  await snap('subiendo', 1670)
  await state()
  await key('e')
  await page.waitForFunction(() => demo.p.ride === 'spiral', null, { timeout: 5400 })
  await snap('escalera')
  await walk(() => demo.p.y > 57.8)
  await snap('medio')
  await state()
  await walk(() => demo.p.y > 60.22)
  await snap('ultimo')
  await state()
  await walk(() => demo.p.ride === 'top')
  await snap('mirador')
  await state()
  await key('e')
  await page.keyboard.down('Shift')
  await walk(() => demo.p.ride === 'return')
  await page.keyboard.up('Shift')
  await state()
  await key('e')
  await page.waitForFunction(() => demo.p.ride === 'steps', null, { timeout: 6500 })
  await walk(() => !demo.p.ride)
  await state()
  await snap('sali')

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
