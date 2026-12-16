import { traslado } from './traslado.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const vite = await createServer({ server: { host: '127.0.0.1', port: 5268, hmr: false, watch: null } })
let browser
try {
  await vite.listen()
  console.log('Vite', vite.resolvedUrls.local[0])
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    timeout: 35000,
    args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 864, height: 486 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-260))
    }
  })
  const press = (k) => page.keyboard.press(k)
  async function status() {
    return page.evaluate(() => {
      const { p, state, nearest, cab } = demo
      return {
        t: state.time,
        fps: Math.round(state.fps),
        x: p.x,
        z: p.z,
        speed: p.speed,
        drive: p.drive,
        model: p.model,
        change: p.change?.t,
        label: document.querySelector('#interact').innerText,
        offer: document.querySelector('#eventUse').innerText,
        toast: document.querySelector('#toast')?.innerText,
        mode: state.mode,
        balance: state.wallet.balance,
        phase: cab.status.phase,
        service: cab.status.service,
        passenger: cab.status.passenger,
        id: p.car?.id || nearest(p)?.id,
        locked: cab.locked,
      }
    })
  }
  async function shot(name) {
    await page.screenshot({ path: 'qa/taxi-web-' + name + '.jpg', quality: 91, timeout: 65000 })
    console.log(name, await status())
  }
  const until = (fn) => page.waitForFunction(fn, null, { timeout: 85000 })
  await page.goto(vite.resolvedUrls.local[0] + '?qa', { waitUntil: 'commit', timeout: 150000 })
  console.log('Loading game')
  await page.waitForFunction(() => !!window.demo, null, { timeout: 150000 })
  console.log('Ready')
  await page.evaluate(() => {
    demo.state.quality = 0.68
    window.dispatchEvent(new Event('resize'))
  })
  await page.waitForFunction(() => demo.state.time > 0.15, null, { timeout: 125000 })
  try {
    if (!process.argv.includes('day')) await page.evaluate(() => demo.pose(-31, 1.71, 0, 6, 13, 5, 22))
    await press('m')
    await traslado(page, 9)
    console.log('Destination', await status())
    await until(() => demo.p.x < -370 && !demo.state.mode)
    await shot('taxi')
    const start = await status()
    assert(start.id >= 12 && start.id <= 14)
    await press('e')
    const entering = await status()
    console.log('E', entering)
    assert(entering.change != null || entering.drive, 'No se inició el ingreso')
    await until(() => demo.p.drive && !demo.p.change)
    await shot('habilitar')
    await press('f')
    await shot('sube')
    await until(() => demo.cab.status.phase === 'ride')
    await press('c')
    await shot('cabina')
    await press('c')
    await shot('viaje')
    assert(
      await page.evaluate(() => {
        const [a, b] = ['#eventUse', '#interact'].map((id) =>
          document.querySelector(id).getBoundingClientRect(),
        )
        return a.bottom <= b.top || a.top >= b.bottom || a.left >= b.right || a.right <= b.left
      }),
      'Los controles del taxi se pisan',
    )
    await page.keyboard.down('w')
    await until(() => demo.p.x >= -356)
    await page.keyboard.up('w')
    await page.keyboard.down('Space')
    await until(() => Math.abs(demo.p.speed) < 0.05)
    await page.keyboard.up('Space')
    await shot('freno')
    if ((await status()).x < -350) {
      await page.keyboard.down('w')
      await until(() => demo.p.x >= -348)
      await page.keyboard.up('w')
      await page.keyboard.down('Space')
      await until(() => Math.abs(demo.p.speed) < 0.05)
      await page.keyboard.up('Space')
    }
    await until(() => demo.state.wallet.balance > 30000)
    await shot('pago')
    const paid = await status()
    assert(paid.balance > start.balance)
    await press('f')
    await until(() => demo.cab.status.phase === 'ride')
    await press('f')
    await press('f')
    await until(() => !demo.cab.active)
    assert.equal((await status()).balance, paid.balance)
    await press('e')
    await until(() => !demo.p.drive && !demo.p.change)
    await shot('fin')
    assert.equal(errors.length, 0)
    console.log('OK taxi web')
  } catch (e) {
    await shot('error')
    console.log(
      await page.evaluate(() => {
        const { p, vehicles, bodyGap } = demo
        return vehicles
          .filter((o) => Math.hypot(p.x - o.x, p.z - o.z) < 12)
          .map((o) => [o.id, o.x, o.z, o.a, o.speed, o.busy, o.reserved, bodyGap(o, p.x, p.z)])
      }),
    )
    throw e
  }
} finally {
  await browser?.close()
  await vite.close()
}
