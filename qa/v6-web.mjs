import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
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
    console.log(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })

  const url = process.argv[2]
  const report = { url, errors, clips: [], http: [], failed: [] }
  assert(url)
  page.on('requestfailed', (req) => report.failed.push([req.url(), req.failure()?.errorText]))
  const audioChecks = []
  page.on('response', (response) => {
    const mp3 = response.url().match(/-(julio|parada)\.mp3$/)
    if (mp3) {
      const file = mp3[1] + '.mp3'
      audioChecks.push(
        response.body().then((bytes) => ({ file, match: bytes.equals(fs.readFileSync('public/' + file)) })),
      )
    }
    report.http.push([response.status(), response.url()])
  })
  const start = Date.now()
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
  console.log(response.status(), page.url(), await page.title())
  assert.equal(response.status(), 200)
  assert.equal(new URL(page.url()).origin, new URL(url).origin)
  await page.waitForFunction(
    () => !document.querySelector('#loading') && document.querySelector('#where')?.textContent,
    null,
    { timeout: 100000 },
  )
  assert(
    await page.evaluate(() => !window.demo && !!document.querySelector('canvas#view').getContext('webgl2')),
  )
  report.ms = Date.now() - start
  console.log('Escena lista', report.ms)
  const press = (key) => page.keyboard.press(key)
  const snap = (name) => page.screenshot({ path: 'qa/rev-web-' + name + '.jpg', quality: 91 })
  await snap('plaza')
  await page.evaluate(() => {
    window.played = []
    const start = AudioBufferSourceNode.prototype.start
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start = function (...a) {
      if (this.context instanceof AudioContext && !this.loop && this.buffer?.duration > 1) {
        const info = { seconds: this.buffer.duration, started: this.context.currentTime }
        this.record = info
        played.push(info)
        this.addEventListener('ended', () => (info.ended = this.context.currentTime))
      }
      return start.apply(this, a)
    }
    AudioBufferSourceNode.prototype.stop = function (...a) {
      if (this.record) this.record.stopped = this.context.currentTime
      return stop.apply(this, a)
    }
  })

  await press('8')
  await page.waitForFunction(() => /Subir/.test(document.querySelector('#interact').textContent))
  await press('e')
  await page.waitForFunction(() => document.querySelector('#guide').textContent.includes('Timbre'))
  await press('e')
  await page.waitForFunction(() => document.querySelector('#speed').textContent.includes('100'))
  await page.waitForTimeout(500)
  await page.mouse.move(40, 340)
  await page.mouse.down()
  for (const [tag, x] of [
    ['derecha', 656],
    ['fondo', 1284],
  ]) {
    await page.mouse.move(x, 340, { steps: 10 })
    await page.waitForTimeout(450)
    await snap(tag)
  }
  await page.mouse.up()
  await page.keyboard.down('w')
  await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) > 4)
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await page.waitForFunction(() => parseInt(document.querySelector('#speed').textContent) === 0)
  await page.keyboard.up('Space')
  await press('e')
  await page.waitForFunction(() => document.querySelector('#guide').textContent.includes('Timbre'))
  for (const [spot, seconds, slug] of [
    ['3', 99.38, 'julio'],
    ['7', 68.76, 'parada'],
  ]) {
    await press(spot)
    await page.waitForTimeout(450)
    await page.keyboard.down('w')
    await page.waitForFunction((sec) => played.some((p) => Math.abs(p.seconds - sec) < 0.1), seconds, {
      timeout: 6000,
    })
    await page.keyboard.up('w')
    await page.waitForTimeout(1800)
    await snap(slug)
    await press('1')
    await page.waitForTimeout(530)
  }
  report.clips = await page.evaluate(() => played)
  console.log(report.clips)
  report.transfer = await page.evaluate(() =>
    performance.getEntriesByType('resource').reduce((n, r) => n + r.transferSize, 0),
  )
  console.log('Bytes, respuestas y fallos', report.transfer, report.http.length, report.failed)
  report.audioChecks = await Promise.all(audioChecks)
  assert(report.audioChecks.length === 2 && report.audioChecks.every((check) => check.match))
  const photo = await page.locator('meta[property="og:image"]').getAttribute('content')
  assert.equal(photo, new URL('/obelisco.jpg', url).href)
  const image = await page.request.get(photo)
  assert(image.ok() && image.headers()['content-type'].startsWith('image/jpeg'))
  assert((await image.body()).equals(fs.readFileSync('datos/obelisco-web.jpg')))
  report.preview = photo
  fs.writeFileSync('qa/v6-web.json', JSON.stringify(report, null, 2))
  assert.equal(report.clips.length, 2)
  assert(report.clips.every((p) => p.ended > 0 && p.stopped > 0))
  assert.equal(report.failed.length, 0)
  assert(report.http.every(([status]) => status < 400))
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
