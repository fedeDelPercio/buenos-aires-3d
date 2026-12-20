import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { via, lateral, tramo } from '../src/lanusPlano.js'

const output = 'backups/roca-qa'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5396, strictPort: true, hmr: false, watch: null },
})
let browser
const errors = []
try {
  await mkdir(output, { recursive: true })
  await server.listen()
  browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => {
    errors.push(e.message.slice(0, 420))
    console.error('Chrome:', errors.at(-1))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 420))
  })
  await page.goto(server.resolvedUrls.local[0] + '?qa&liviano', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.demo?.roca && !document.querySelector('#loading'), null, {
    timeout: 155000,
  })
  console.log('BAGAME cargado')
  const snapshot = (name) => page.screenshot({ path: output + '/' + name + '.jpg', quality: 93 })
  const pose = async (a, b, y = 1.715) =>
    page.evaluate(([x, z, X, Z, Y]) => demo.pose(x, Y, z, X, Y + 0.18, Z, 16), [...a, ...b, y])
  const state = () =>
    page.evaluate(() => ({
      ...demo.roca.status,
      p: [demo.p.x, demo.p.y, demo.p.z],
      space: demo.state.space,
      prompt: demo.roca.prompt(),
    }))
  const walkUntil = async (condition, arg, timeout = 9000) => {
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(condition, arg, { timeout })
    } finally {
      await page.keyboard.up('w')
    }
  }

  // Walk through the actual west entrance and stair into the boarded platform.
  await page.keyboard.press('m')
  await page.locator('#z-travel').click()
  await page.waitForFunction(() => demo.p.z > 4500 && demo.p.z < 4610)
  await pose(via(-19.5, -12), via(-10.8, -12))
  await walkUntil(() => (demo.p.x + 2) * 0.96 + (demo.p.z - 4600) * 0.28 > -12.82)
  let s = await state()
  assert(s.p[1] > 3.05 && s.p[1] < 3.24, 'altura andén oeste')
  await snapshot('01-lanus-anden')
  await page.evaluate(
    ([X, Z]) => {
      demo.p.a = Math.atan2(X - demo.p.x, Z - demo.p.z)
    },
    via(-10.55, -8.65),
  )
  await walkUntil(() => demo.roca.prompt().includes('Constitución'), null, 9800)
  s = await state()
  assert(lateral(s.p[0], s.p[2]) < -9.91 && tramo(s.p[0], s.p[2]) > -10.2)
  await snapshot('02-lanus-puertas')
  await page.keyboard.press('e')
  await page.waitForFunction(() => demo.roca.status.elapsed > 0.68, null, { timeout: 4500 })
  assert.equal((await state()).space, 'roca-lanus')
  await snapshot('03-roca-interior')
  await page.waitForFunction(() => demo.roca.status.phase === 'llegada', null, { timeout: 10000 })
  s = await state()
  assert.equal(s.station, 'constitucion')
  assert.equal(s.elapsed, 5.05)
  assert.equal(s.space, 'roca-constitucion')
  assert.equal(s.prompt, 'Bajar en Constitución')
  assert(s.p[2] > 2768 && s.p[2] < 2784)
  await page.keyboard.press('e')
  await page.waitForFunction(() => !demo.roca.inside && demo.roca.prompt().includes('Lanús'))
  await snapshot('04-constitucion-anden')
  await page.keyboard.press('e')
  await page.waitForFunction(() => demo.roca.status.phase === 'llegada', null, { timeout: 10000 })
  s = await state()
  assert.equal(s.station, 'lanus')
  assert(s.p[2] > 4580 && s.p[2] < 4612)
  await page.keyboard.press('e')
  await page.waitForFunction(() => !demo.roca.inside && demo.roca.prompt().includes('Constitución'))
  // Check the other boarding route independently, from the public concourse
  // up the real ramp and into Andén 4, rather than only from the arrival spawn.
  await page.keyboard.press('m')
  await page.locator('#z-travel').click()
  await page.waitForFunction(() => Math.abs(demo.p.z) < 100)
  await page.keyboard.press('m')
  await page.getByRole('button', { name: /Plaza Constitución/ }).click()
  await page.waitForFunction(() => demo.p.z > 2549 && demo.p.z < 2650)
  await pose([-101, 2745], [-101, 2770])
  await walkUntil(() => demo.p.z > 2766)
  assert((await state()).p[1] > 3.05, 'altura del andén elevado desde el hall')
  assert.deepEqual(errors, [])
  console.log('OK · escalera real en Lanús, E en los andenes, ida y vuelta de 5 s, descenso libre')
} finally {
  if (errors.length) console.log(errors.slice(0, 6))
  await browser?.close()
  await server.close()
}
