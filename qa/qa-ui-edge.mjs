import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const prefix = 'qa/qa-ui-edge' + (process.argv[2] || '') + '-'
const report = prefix + 'results.json',
  log = []
const rec = (entry) => {
  log.push(entry)
  fs.writeFileSync(report, JSON.stringify(log, null, 1))
  console.log(JSON.stringify(entry).slice(0, 290))
}
const url = pathToFileURL('Buenos Aires.html').href + '?qa'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const cdp = await page.context().newCDPSession(page)
  page.on('pageerror', (e) => rec({ error: e.message }))
  page.on('console', (e) => {
    if (e.type() === 'warning' || e.type() === 'error') rec({ console: e.text().slice(-360) })
  })
  const wait = (t) => page.waitForTimeout(t)
  const shot = async (n) => {
    rec({
      n,
      ...(await page.evaluate(() => ({
        x: demo.p.x,
        z: demo.p.z,
        a: demo.p.a,
        pitch: demo.p.pitch,
        drive: demo.p.drive,
        time: demo.state.time,
        mode: demo.state.mode,
        notice: document.querySelector('#notice').className,
        audio: window.a?.state,
      }))),
    })
    await page.screenshot({ path: prefix + n + '.jpg', quality: 83 })
  }
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.a = this
      }
    }
  })
  await page.goto(url)
  await page.waitForFunction(() => !!window.demo?.state?.running)
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 2 }] : [] })
  await shot('start')
  for (let j = 0; j < 2; j++) {
    await touch('touchStart', 125, 335)
    for (let i = 0; i < 20; i++) {
      await touch('touchMove', 125 + i * 10, 335 + i * 3)
      await wait(12)
    }
    await touch('touchEnd')
    await wait(180)
    await shot('look' + j)
  }
  await touch('touchStart', 70, 770)
  await touch('touchMove', 70, 726)
  await wait(1200)
  await touch('touchEnd')
  await shot('walk')
  await page.locator('#switch').tap()
  await wait(280)
  await shot('drive')
  await page.locator('#switch').tap()
  await wait(160)
  for (let j = 0; j < 2; j++) {
    await page.keyboard.press('p')
    await wait(2750)
    await shot('pause' + j)
    await page.locator('#switch').tap()
    await wait(180)
    await shot('pausedDrive' + j)
    await page.keyboard.press('p')
    await wait(80)
  }
  await page.locator('#radar').tap()
  await page.locator('[data-to="1"]').tap()
  await wait(330)
  await page.locator('#interact').tap()
  await wait(680)
  await shot('door')
} catch (e) {
  rec({ exception: e.stack })
  process.exitCode = 1
} finally {
  await browser.close()
}
