import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { host } from '../online/local.mjs'
import { dir, duracion } from './plan.mjs'
const site = process.argv[2] || 'http://127.0.0.1:5281'
const server = process.argv[2] ? null : host(5281)
let browser
try {
  mkdirSync(dir, { recursive: true })
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site + '/trailer')
  assert.match(await page.title(), /BAGAME/)
  const video = page.locator('video')
  await video.evaluate(async (v) => {
    v.muted = true
    await v.play()
  })
  await page.waitForFunction(() => document.querySelector('video').currentTime > 0.8)
  const data = await video.evaluate((v) => {
    v.pause()
    return [v.duration, v.videoWidth, v.videoHeight]
  })
  assert.deepEqual(data, [duracion, 1920, 1080])
  console.log('Reproducción', data)
  for (const [w, h] of [
    [1366, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    assert(await page.locator('.play').isVisible())
    assert(await page.locator('a[download]').isVisible())
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: dir + '/pagina-' + w + '.jpg', quality: 90 })
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  let movieRequests = 0
  page.on('request', (r) => {
    if (r.url().includes('BAGAME.mp4')) movieRequests++
  })
  await page.locator('.play').click()
  await page.waitForSelector('#loading .bagame', { state: 'attached' })
  await page.screenshot({ path: dir + '/carga.jpg' })
  assert.match(await page.title(), /^BAGAME/)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 160000 })
  await page.keyboard.press('h')
  await page.locator('#controls .bagame').waitFor()
  assert.equal(await page.locator('#controls a[href="/trailer"]').count(), 1)
  await page.screenshot({ path: dir + '/controles.jpg' })
  await page.keyboard.press('h')
  await page.locator('#help').waitFor()
  assert.equal(movieRequests, 0)
  assert.deepEqual(errors, [])
  console.log('BAGAME carga y controles, video bajo demanda, sin errores')
} finally {
  await browser?.close()
  server?.close()
}
