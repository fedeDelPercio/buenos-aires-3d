import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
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
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = process.argv[2] || pathToFileURL(resolve('Buenos Aires.html')).href
  const failed = []
  page.on('response', (response) => {
    if (response.status() >= 400) failed.push([response.url(), response.status()])
  })
  const started = Date.now()
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 96000 })
  assert(response.ok())
  assert.equal(new URL(page.url()).origin, new URL(url).origin)
  await page.waitForFunction(
    () => !document.querySelector('#loading') && !!document.querySelector('#where')?.textContent,
    null,
    { timeout: 100000 },
  )

  let snap = async (name, t = 150) => {
    await page.waitForTimeout(t)
    await page.screenshot({ path: 'qa/rev-' + name + '.jpg', quality: 92 })
  }
  let key = (k) => page.keyboard.press(k)

  assert(await page.evaluate(() => !window.demo && !!document.querySelector('#view').getContext('webgl2')))
  console.log('Carga 3D', Date.now() - started, 'ms', page.url())
  const mode = async (name) => {
    try {
      await page.locator('#hud[data-hands="' + name + '"]').waitFor({ state: 'visible', timeout: 22000 })
    } catch (error) {
      console.log(
        'No pasó a',
        name,
        await page.locator('#hud').getAttribute('data-hands'),
        await page.locator('#hud').innerText(),
        errors,
      )
      await snap('v8web-error')
      throw error
    }
  }
  const visit = async (id) => {
    await page.locator('#street').click()
    await page.locator('[data-scene="' + id + '"]').click()
    await page.locator('#eventUse').waitFor()
    await page.locator('#eventUse').click()
  }
  const buy = async (kind, label) => {
    await mode('buy')
    await mode(kind)
    const button = page.locator('#consume')
    assert.equal(await button.textContent(), label)
    await snap('v8web-' + kind)
    if (kind === 'cafe') await button.click()
    else await page.mouse.click(640, 313)
    await mode('use')
    await mode('idle')
    assert(!(await button.isVisible()))
    await key('Escape')
    console.log(label, 'OK')
  }
  await key('3')
  await page.locator('#interact').filter({ hasText: 'Entrar a Güerrín' }).click()
  await page.locator('#interact').filter({ hasText: 'Pedir una porción' }).click()
  await buy('pizza', 'Comer la porción')
  await visit('cafe')
  await buy('cafe', 'Tomar el cortado')
  assert.equal(await page.locator('[data-scene]').count(), 18)
  assert.equal(await page.locator('[data-scene="turista"]').count(), 0)
  await visit('ayuda')
  await mode('ayuda')
  await snap('v8web-ayuda', 1083)
  await mode('idle')
  await key('5')
  await page.waitForTimeout(537)
  await key('e')
  await page
    .locator('#interact')
    .filter({ hasText: 'Bajar del auto' })
    .waitFor({ state: 'visible', timeout: 30000 })
  console.log('Sentado al volante de', await page.locator('#speed').textContent())
  await key('c')
  await mode('wheel')
  await snap('v8web-auto')
  await key('8')
  await mode('idle')
  await page.waitForTimeout(467)
  await key('e')
  await page.waitForTimeout(300)
  await key('e')
  await mode('wheel')
  await snap('v8web-bondi')
  console.log('18 encuentros sin la turista, empujar, auto y colectivo OK', { errors, failed })
  assert.deepEqual(failed, [])

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
