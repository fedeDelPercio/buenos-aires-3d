import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const url = (process.env.BA_SITE || pathToFileURL('Buenos Aires.html').href) + '?qa&liviano'
const page = await browser.newPage({ viewport: { width: 1200, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const shot = (name) =>
  page.screenshot({
    path: 'qa/sensibilidad-' + (process.env.BA_SITE ? 'web' : 'local') + '-' + name + '.jpg',
    quality: 93,
  })
const key = (k) => page.keyboard.press(k)
const ready = () => page.waitForFunction(() => window.demo?.state.time > 0.5, null, { timeout: 120000 })
const read = () => page.evaluate(() => [demo.p.a, demo.p.pitch])
async function turn() {
  await page.mouse.move(590, 340)
  const [x, y] = await read()
  await page.mouse.down()
  await page.mouse.move(670, 360)
  const [a, b] = await read()
  await page.mouse.up()
  await page.evaluate(() => document.exitPointerLock?.())
  return [x - a, y - b]
}
try {
  await page.goto(url, { waitUntil: 'commit', timeout: 90000 })
  await ready()
  const baseline = await turn()
  assert(Math.abs(baseline[0] - 0.204) < 0.002 && Math.abs(baseline[1] - 0.051) < 0.002)
  await key('h')
  await page.waitForSelector('#sensitivity')
  const slider = page.locator('#sensitivity')
  await slider.focus()
  await key('Home')
  assert.equal(await slider.inputValue(), '20')
  await key('End')
  assert.equal(await slider.inputValue(), '250')
  for (let n = 0; n < 20; n++) await key('ArrowLeft')
  assert.equal(await slider.inputValue(), '150')
  await shot('controles')
  await key('h')
  const increased = await turn()
  for (let i = 0; i < 2; i++) assert(Math.abs(increased[i] - baseline[i] * 1.5) < 0.002)
  console.log('Giros al 100% y 150%', baseline, increased)
  await page.reload({ waitUntil: 'commit', timeout: 90000 })
  await ready()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#help')
  assert.equal(await slider.inputValue(), '150')
  assert.equal(await page.locator('#sensitivityValue').textContent(), '150 %')
  await shot('movil')
  await page.click('#resetLook')
  assert.equal(await slider.inputValue(), '100')
  assert.equal(await page.evaluate(() => demo.state.sensitivity), 1)
  assert.deepEqual(errors, [])
  console.log('OK teclado, límites, movimiento real, persistencia, diseño móvil y restablecimiento')
} catch (e) {
  await shot('error').catch(() => {})
  throw e
} finally {
  await browser.close()
}
