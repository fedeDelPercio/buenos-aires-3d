import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const prefix = 'qa/qa-ui' + (process.argv[2] || '') + '-'
const report = prefix + 'result.json',
  log = []
const rec = (entry) => {
  log.push(entry)
  fs.writeFileSync(report, JSON.stringify(log, null, 1))
  console.log(JSON.stringify(entry).slice(0, 200))
}
const url = pathToFileURL('Buenos Aires.html').href + '?qa'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => rec({ error: e.message }))
  page.on('console', (e) => {
    if (e.type() === 'warning' || e.type() === 'error') rec({ console: e.text().slice(-360) })
  })
  page.on('requestfailed', (r) => rec({ fail: r.url().slice(0, 100) }))
  await page.addInitScript(() => {
    window.qaAudio = []
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.qaAudio.push(this)
      }
    }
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
  const shot = async (n, capture = true) => {
    const o = await page.evaluate(() => ({
      where: document.querySelector('#where')?.textContent,
      ...window.demo?.p,
      action: document.querySelector('#interact')?.textContent,
      notice: document.querySelector('#notice')?.textContent,
      state: window.demo?.state,
      locked: !!document.pointerLockElement,
      cam: !!document.querySelector('#speed')?.textContent,
      audio: window.qaAudio.map((x) => x.state),
      uiWidth: document.documentElement.scrollWidth,
      maps: document.querySelectorAll('[data-to]').length,
      menu: document.querySelector('h2')?.textContent,
    }))
    rec({ n, ...o })
    if (capture) await page.screenshot({ path: prefix + n + '.jpg', quality: 88 })
  }
  await page.goto(url)
  await page.waitForFunction(() => !!window.demo?.state?.running)
  await wait(500)
  await shot('F1-start')
  await hold('w', 2000)
  await hold('ArrowLeft', 480)
  await shot('F1-advance')
  await press('m')
  await shot('F2-map')
  await page.locator('[data-to="2"]').click()
  await wait(250)
  await shot('F2-outside')
  await hold('w', 3000)
  await shot('F2-inside')
  await press('e')
  await shot('F2-order')
  await hold('s', 3000)
  await shot('F2-exit')
  await press('2')
  await shot('F3-door')
  await press('e', 300)
  await shot('F3-steps')
  await wait(1100)
  await shot('F3-stairs')
  await page.waitForFunction(() => demo.p.ride === 'lift')
  await wait(1700)
  await shot('F3-lift')
  await page.waitForFunction(() => demo.p.ride === 'spiral', null, { timeout: 30000 })
  await wait(1700)
  await shot('F3-spiral')
  await page.waitForFunction(() => demo.p.ride === 'top', null, { timeout: 30000 })
  await wait(285)
  await shot('F3-top')
  for (let i = 0; i < 3; i++) {
    await hold('ArrowRight', 830)
    await shot('F3-window' + i)
  }
  await press('e')
  await press('e')
  await shot('F3-back')
  await press('5')
  await press('f')
  await shot('F4-driving')
  await hold('w', 1750)
  await shot('F4-speed')
  await hold('d', 550)
  await shot('F4-turn')
  await hold('Space', 900)
  await shot('F4-brake')
  await press('c')
  await shot('F4-cam')
  await press('v')
  await shot('F4-model')
  await press('f')
  await shot('F4-walk')
  await press('l')
  await press('r', 1350)
  await shot('F4-weather')
  await press('r', 1500)
  await shot('F4-weatherBack')
  await press('t')
  await page.locator('#autoTime').uncheck()
  await shot('F4-cycle')
  await press('Escape')
  await shot('F4-cycleEsc', false)
  await page.mouse.click(550, 340)
  await wait(250)
  await shot('F4-locked', false)
  await page.mouse.move(660, 410)
  await wait(250)
  await shot('F4-pointer', false)
  await press('h')
  await shot('F4-unlocked', false)
  await press('Escape')
  await press('p')
  await shot('F4-pause', false)
  await hold('w', 500)
  await shot('F4-pause2', false)
  await press('p')
  await page.setViewportSize({ width: 390, height: 844 })
  await wait(450)
  await shot('F1-mobile')
  for (const menu of ['#help', '#radar', '#clock']) {
    await page.locator(menu).click()
    await wait(200)
    await shot('F1-mobile' + menu.slice(1))
    await page.locator('#close').click()
  }
  await page.locator('#radar').click()
  await page.locator('[data-to="5"]').click()
  await wait(220)
  await shot('F1-mobileJump')
  await press('2')
  await press('e')
  await press('f')
  await shot('F3-interrupt', false)
  await page.reload()
  await page.waitForFunction(() => !!window.demo?.state?.running)
  await wait(380)
  await shot('F1-reload', false)
} catch (e) {
  rec({ exception: e.stack })
  process.exitCode = 1
} finally {
  await browser.close()
}
