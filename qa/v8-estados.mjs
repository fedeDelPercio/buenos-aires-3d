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
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { timeout: 92000, waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 72000 })

  let snap = async (name, t = 150) => {
    await page.waitForTimeout(t)
    await page.screenshot({ path: 'qa/rev-' + name + '.jpg', quality: 92 })
  }
  let key = (k) => page.keyboard.press(k)

  const until = (f, a) => page.waitForFunction(f, a, { timeout: 20000 })
  const visit = async (id) => {
    await key('j')
    await page.locator('[data-scene="' + id + '"]').click()
    await until(() => !!demo.eventPrompt())
  }
  const mode = async (name) => until((x) => demo.hands.status.mode === x, name)
  const current = async () => page.evaluate(() => demo.hands.status)
  const move = async (k) => {
    await page.keyboard.down(k)
    await page.waitForTimeout(478)
    await page.keyboard.up(k)
  }
  await visit('cafe')
  await key('f')
  await until(() => demo.hands.status.notes)
  await key('p')
  const paused = await current()
  await page.waitForTimeout(454)
  assert.equal((await current()).order, paused.order)
  await key('p')
  await key('1')
  await mode('idle')
  assert.equal((await current()).held, '')
  console.log('Pago pausado y traslado antes de recibir el pedido OK')
  await visit('cafe')
  await key('f')
  await mode('cafe')
  await page.mouse.move(612, 308)
  await page.mouse.down()
  await page.mouse.move(723, 308, { steps: 6 })
  await page.mouse.up()
  await key('Escape')
  await move('a')
  assert.equal((await current()).mode, 'cafe')
  await snap('v8-caminar')
  await key('5')
  await page.waitForTimeout(504)
  await key('e')
  await until(() => demo.p.drive && !demo.p.change)
  await key('c')
  await mode('wheel')
  assert.equal((await current()).held, 'cafe')
  assert(!(await page.locator('#consume').isVisible()))
  await key('Space')
  await key('e')
  await until(() => !demo.p.drive && !demo.p.change)
  await mode('cafe')
  console.log('Caminar, arrastrar, subir, frenar y bajar sin tomar el cortado OK')
  assert.equal(await page.evaluate(() => demo.festival.sites.some(s => s.key === 'turista')), false)
  await visit('ayuda')
  await key('f')
  await mode('ayuda')
  await until(() => demo.eventPrompt()?.includes('Soltar'))
  await key('f')
  await mode('cafe')
  console.log('Turista ausente, empujar y soltar con recuperación del vaso OK')
  await key('3')
  await page.waitForTimeout(493)
  await key('e')
  await until(() => demo.p.indoors)
  await key('e')
  assert.equal((await current()).mode, 'cafe')
  await key('Space')
  await mode('use')
  await key('Space')
  await mode('idle')
  await key('e')
  await mode('pizza')
  await page.mouse.dblclick(670, 335)
  await mode('idle')
  assert(!(await current()).held)
  assert(!(await page.locator('#consume').isVisible()))
  console.log('Un solo pedido a la vez, espacio y doble clic OK')
  await visit('cafe')
  await key('f')
  await mode('cafe')
  await page.mouse.click(640, 330)
  await mode('idle')
  await until(() => demo.eventPrompt()?.includes('cortado'))
  await page.mouse.click(650, 334)
  await until(() => !!document.pointerLockElement)
  await key('f')
  await mode('cafe')
  await page.mouse.click(640, 330)
  await mode('idle')
  await key('Escape')
  assert(!(await current()).held)
  console.log('Segundo cortado en el mismo puesto OK')
  const perf = await page.evaluate(() => [demo.state.quality, demo.state.scale, demo.state.fps])
  console.log('Calidad, escala, FPS (Chrome headless)', perf, 'Errores', errors)

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
