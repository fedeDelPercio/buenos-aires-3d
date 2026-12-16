import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import assert from 'node:assert/strict'
const site = host(5282)
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1250, height: 755 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message, e.stack?.slice(0, 255))
})
page.setDefaultTimeout(18000)
const wait = (fn) => page.waitForFunction(fn, null, { timeout: 45000 })
const key = (k) => page.keyboard.press(k)
try {
  await page.goto('http://127.0.0.1:5282/?qa&liviano', { waitUntil: 'commit' })
  await page.waitForFunction(() => !!window.demo?.hands, null, { timeout: 110000 })
  await key('m')
  await page.click('#dest [data-to="2"]')
  await wait(() => document.querySelector('#interact').textContent.includes('Entrar'))
  await key('e')
  await wait(() => demo.p.indoors)
  await key('e')
  await wait(() => demo.hands.ready() && demo.hands.status.held === 'pizza')
  await key('i')
  await page.waitForSelector('#bagSave')
  await key('e')
  await wait(() => !demo.hands.carrying && !document.querySelector('[data-item="pizza"]').disabled)
  await page.screenshot({ path: 'qa/mochila.jpg', quality: 94 })
  assert.equal(await page.locator('#bagFoods [data-item]').count(), 5)
  assert.equal(await page.locator('#bagGear [data-slot]').count(), 6)
  console.log('Güerrín, inventario y guardado OK')
  await page.click('[data-item="pizza"]')
  await wait(() => !demo.state.mode && demo.hands.ready())
  await key('Space')
  await wait(() => !demo.hands.carrying)
  await page.click('#openBag')
  assert(await page.locator('[data-item="pizza"]').isDisabled())
  await page.click('#bagMap')
  await page.click('[data-group="armerias"] >> nth=0')
  await wait(() => !demo.state.mode && !demo.p.indoors)
  await key('i')
  await page.click('#bagGear [data-slot="3"]')
  await wait(() => demo.pulso.active && demo.pulso.sim.slot === 3)
  assert.deepEqual(errors, [])
  console.log('Sacar, consumir una vez, atajo a armerías y equipo OK')
} catch (e) {
  await page.screenshot({ path: 'qa/error-mochila.jpg', quality: 80 }).catch(() => {})
  throw e
} finally {
  await browser.close()
  site.close()
}
