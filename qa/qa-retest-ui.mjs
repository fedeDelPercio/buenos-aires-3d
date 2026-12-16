import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const prefix = 'qa/qa-retest-ui' + (process.argv[2] || '') + '-'
const report = prefix + 'result.json',
  log = []
const rec = (entry) => {
  log.push(entry)
  fs.writeFileSync(report, JSON.stringify(log, null, 1))
  console.log(JSON.stringify(entry).slice(0, 190))
}
const url = pathToFileURL('Buenos Aires.html').href + '?qa'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
  page.setDefaultTimeout(30000)
  page.on('pageerror', (e) => rec({ error: e.message }))
  page.on('console', (e) => {
    if (e.type() === 'warning' || e.type() === 'error') rec({ console: e.text().slice(-360) })
  })
  const wait = (t) => page.waitForTimeout(t),
    press = async (k, d = 175) => {
      await page.keyboard.press(k)
      await wait(d)
    }
  const hold = async (k, t) => {
    await page.keyboard.down(k)
    await wait(t)
    await page.keyboard.up(k)
    await wait(120)
  }
  const shot = async (n) => {
    const o = await page.evaluate(() => ({
      where: document.querySelector('#where')?.textContent,
      ...window.demo?.p,
      action: document.querySelector('#interact')?.textContent,
      notice: document.querySelector('#notice')?.textContent,
      state: window.demo?.state,
      paused: document.querySelector('#hud').classList.contains('paused'),
      locked: !!document.pointerLockElement,
      events: getComputedStyle(document.querySelector('#switch')).pointerEvents,
    }))
    rec({ n, ...o })
    await page.screenshot({ path: prefix + n + '.jpg', quality: 85 })
  }
  const tap = async (s) => {
    let { x, y, width: w, height: h } = await page.locator(s).boundingBox()
    await page.mouse.click(x + w * 0.5, y + h * 0.5)
    await wait(200)
  }
  await page.goto(url)
  await page.waitForFunction(() => !!window.demo?.state?.running)
  await wait(320)
  for (let i = 0; i < 2; i++) {
    await press('p', 3100)
    await shot('H5-' + i + '-before')
    await tap('#switch')
    await press('f')
    await shot('H5-' + i + '-after')
    await press('p')
    await tap('#switch')
    await shot('H5-' + i + '-resume')
  }
  if (process.argv[3] === 'pause') {
    await page.mouse.click(512, 295)
    await wait(220)
    await page.mouse.click(512, 295)
    await wait(240)
    await shot('H5-normal-lock')
  } else {
    await press('2')
    await shot('H6-door')
    await wait(1550)
    await shot('H6-doorB')
    await press('e', 380)
    await shot('H6-steps')
    await wait(1200)
    await shot('H6-stepsB')
    await page.waitForFunction(() => demo.p.ride === 'lift')
    await wait(600)
    await shot('F3-lift')
    await page.waitForFunction(() => demo.p.ride === 'spiral')
    await wait(1650)
    await shot('H7-spiral')
    await wait(2250)
    await shot('H7-spiralB')
    await page.waitForFunction(() => demo.p.ride === 'top')
    await wait(275)
    await shot('H7-top')
    await hold('ArrowRight', 1650)
    await shot('H7-south')
    await press('e')
    await press('e')
    await shot('F3-back')
    await press('3')
    await press('e')
    await press('e')
    await shot('F2-pizza')
    await press('5')
    await press('f')
    await hold('w', 800)
    await shot('F4-drive')
  }
  if (log.some((r) => r.error || r.exception || r.console?.includes('INVALID_OPERATION')))
    process.exitCode = 1
} catch (e) {
  rec({ exception: e.stack })
  process.exitCode = 1
} finally {
  await browser.close()
}
