import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import assert from 'node:assert/strict'

const server = host(5279)
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 0.8 })
  const errors = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => console.error(e.message, e.stack?.slice(0, 270)))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:5279/?qa&liviano&fps', { waitUntil: 'commit' })
  const wait = (fn) => page.waitForFunction(fn, null, { timeout: 60000 })
  await wait(() => !!window.demo?.pulso)
  const free = () =>
    wait(
      () =>
        demo.pulso.active &&
        demo.pulso.status.stage === 'free' &&
        !demo.pulso.status.mission &&
        !demo.pulso.swarm.remaining &&
        !demo.pulso.swarm.shots.length &&
        !demo.state.pulse?.mission,
    )
  await free()
  await page.keyboard.press('f')
  await page.waitForSelector('#p-cancel')
  await page.keyboard.press('f')
  await free()
  console.log('F cancela durante la cuenta regresiva')
  await page.keyboard.press('f')
  await wait(() => demo.pulso.status.stage === 'fight' && demo.pulso.swarm.remaining > 0)
  const top = await page.locator('#p-top').boundingBox()
  const tools = await page.locator('.tools').boundingBox()
  assert(top.y >= tools.y + tools.height || top.x + top.width <= tools.x)
  await page.screenshot({ path: 'qa/cancelar-drones.jpg', quality: 87 })
  await page.click('#p-cancel')
  await free()
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('[data-gear]').count(), 6)
  await page.click('[data-gear="3"]')
  for (const index of [3, 4, 5]) {
    if (index !== 3) await page.keyboard.press(String(index + 1))
    await page.waitForFunction(
      (i) => demo.pulso.sim.slot === i && demo.pulso.sim.lower === 0 && demo.pulso.sim.lock <= 0,
      index,
    )
    const seq = await page.evaluate(() => demo.pulso.sim.sequence)
    await page.mouse.click(615, 341)
    await page.waitForFunction((n) => demo.pulso.sim.sequence > n, seq)
    if (index === 5) assert.equal(await page.evaluate(() => demo.pulso.sim.left), 2)
  }
  console.log('Piñas, cuchillo y granada activados')
  await page.keyboard.press('m')
  await page.click('[data-cat="armerias"]')
  assert.equal(await page.locator('#dest [data-group="armerias"]:visible').count(), 5)
  await page.screenshot({ path: 'qa/mapa-arm.jpg', quality: 83 })
  await page.locator('#dest [data-group="armerias"]').first().click()
  await page.waitForSelector('#interact')
  await page.keyboard.press('e')
  await wait(() => demo.pulso.sim.full)
  console.log('Cinco puestos en M, viaje y recarga con E OK')
  await page.screenshot({ path: 'qa/recarga-arm.jpg', quality: 83 })
  await page.keyboard.press('q')
  await wait(() => !demo.pulso.active)
  assert.deepEqual(errors, [])
  console.log('Botón cancela con drones activos, Q vuelve al paseo')
} finally {
  await browser.close()
  server.close()
}
