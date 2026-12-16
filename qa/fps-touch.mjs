import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const tag = process.argv[2] || 'v9'
const errors = []
let vite
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    deviceScaleFactor: 1,
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-460))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = process.argv[3] || pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  if (url === 'vite') {
    const { createServer } = await import('vite')
    vite = await createServer({ server: { host: '127.0.0.1', port: 5251, hmr: false, watch: null } })
    await vite.listen()
    url = vite.resolvedUrls.local[0] + '?qa'
  }
  url += (url.includes('?') ? '&' : '?') + 'qa&liviano'
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 90000 })
  console.log('Escena lista')

  const wait = (f) => page.waitForFunction(f, null, { timeout: 24000 })
  const tap = (sel) => page.tap(sel, { timeout: 9000 })
  const snap = async (n) => page.screenshot({ path: 'qa/touch-' + tag + '-' + n + '.jpg', quality: 92 })
  await wait(() => demo.state.time > 0.4)
  await snap('inicio')
  await tap('#p-mode')
  await wait(() => demo.pulso.active && demo.pulso.sim.lower === 0)
  await snap('equipo')
  await tap('#p-focus')
  await wait(() => demo.pulso.sim.aim === 1)
  await tap('#p-fire')
  await wait(() => demo.pulso.sim.left < 28)
  await tap('#p-focus')
  await tap('#p-refill')
  await wait(() => demo.pulso.sim.reload > 0)
  await wait(() => demo.pulso.sim.left === 28)
  await tap('#p-slots button:nth-child(2)')
  await wait(() => demo.pulso.sim.slot === 1)
  await tap('#p-play')
  await wait(() => demo.pulso.status.stage === 'fight')
  await snap('pelea')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(530)
  await snap('vertical')
  await tap('#p-mode')
  await snap('calle')
  const connected = () =>
    page.evaluate(() => {
      const arrow = document.getElementById('p-open').getBoundingClientRect()
      const button = document.getElementById('p-mode').getBoundingClientRect()
      return arrow.width >= 28 && Math.abs(arrow.left - button.right) < 2 && button.left >= 0
    })
  assert(await connected(), 'Selector en vertical desde el paseo')
  await tap('#p-open')
  await wait(() => demo.state.mode === 'equipo')
  await snap('selector')
  await tap('[data-gear="1"]')
  await wait(() => demo.pulso.sim.lower === 0)
  assert(await connected(), 'Selector en vertical al equipar')
  await snap('practica')
  await tap('#p-play')
  await wait(() => demo.pulso.status.stage === 'fight')
  await tap('#p-fire')
  await wait(() => demo.pulso.sim.left < 7)
  assert.deepEqual(errors, [])
  console.log('OK · táctil horizontal y vertical, botones, mira, disparos y recarga')
} finally {
  await browser.close()
  await vite?.close()
}
