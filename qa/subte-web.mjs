import { traslado } from './traslado.mjs'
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
  const page = await browser.newPage({ viewport: { width: 864, height: 486 } })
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
    vite = await createServer({ server: { host: '127.0.0.1', port: 5199, hmr: false } })
    await vite.listen()
    url = vite.resolvedUrls.local[0] + '?qa'
  }
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.metro, null, { timeout: 210000 })
  console.log('Escena lista')
  const key = (k) => page.keyboard.press(k)
  const wait = (f, arg) => page.waitForFunction(f, arg, { timeout: 79000 })
  const phase = (s) => wait((s) => demo.metro.status.phase === s, s)
  const snap = async (name) => {
    await page.waitForTimeout(108)
    await page.screenshot({ path: 'qa/subte-' + tag + '-' + name + '.jpg', quality: 94, timeout: 27000 })
    console.log(
      name,
      await page.evaluate(() => [
        demo.metro.status.phase,
        demo.metro.status.station,
        demo.metro.prompt(),
        demo.state.wallet.balance,
        Math.round(demo.state.fps),
      ]),
    )
  }
  await traslado(page, 10)
  await page.waitForTimeout(550)
  const balance = await page.evaluate(() => demo.state.wallet.balance)
  await snap('boca')
  console.log('Acceso', await page.evaluate(() => [demo.p.x, demo.p.z, demo.metro.prompt(), demo.state.mode]))
  assert.match(await page.evaluate(() => demo.metro.prompt()), /Carlos Pellegrini/)
  await key('e')
  await phase('down')
  await snap('escalera')
  await phase('gate')
  await snap('molinete')
  await key('e')
  await phase('platform')
  assert.equal(await page.evaluate(() => demo.state.wallet.balance), balance - 900)
  await snap('anden')
  await wait(() => demo.metro.status.trainT > 2.41)
  await snap('llega')
  await wait(() => demo.metro.status.doors > 0.95)
  await snap('puertas')
  await key('e')
  await phase('train')
  await snap('tren')
  await page.keyboard.down('w')
  await page.waitForTimeout(392)
  await page.keyboard.up('w')
  await phase('moving')
  await key('e')
  await page.evaluate(() => {
    demo.p.a = Math.PI
    demo.p.pitch = -0.05
  })
  await wait(() => demo.metro.status.leg > 4.9)
  await snap('viaje')
  await phase('platform')
  assert.equal(await page.evaluate(() => demo.metro.status.station), 'uruguay')
  await snap('uruguay')
  await key('e')
  await phase('street')
  await snap('salida')
  await traslado(page, 10)
  await page.waitForTimeout(450)
  await key('e')
  await phase('gate')
  await page.keyboard.down('d')
  await wait(() => demo.metro.status.target === 'florida')
  await page.keyboard.up('d')
  await snap('derecha')
  await key('e')
  await phase('platform')
  await wait(() => demo.metro.status.doors > 0.92)
  await key('e')
  await phase('moving')
  await key('e')
  await phase('platform')
  assert.equal(await page.evaluate(() => demo.metro.status.station), 'florida')
  assert.equal(await page.evaluate(() => demo.state.wallet.balance), balance - 1800)
  await page.keyboard.down('w')
  await page.keyboard.down('d')
  await wait(() => /alfajor/.test(demo.metro.prompt()))
  await page.keyboard.up('w')
  await page.keyboard.up('d')
  await key('e')
  await wait((expected) => demo.state.wallet.balance === expected, balance - 2300)
  await wait(() => demo.hands.status.held === 'chocolate' && !demo.hands.busy)
  await snap('alfajor')
  await page.mouse.click(431, 248)
  await wait(() => !demo.hands.status.held && !demo.hands.busy)
  await key('Escape')
  await page.keyboard.down('d')
  await wait(() => /Salida/.test(demo.metro.prompt()))
  await page.keyboard.up('d')
  await key('e')
  await phase('street')
  await snap('florida')
  assert.equal(await page.evaluate(() => demo.state.wallet.balance), balance - 2300)
  assert.deepEqual(errors, [])
  console.log('OK Subte B, ambas direcciones, SUBE y salidas')
} finally {
  await browser.close()
  await vite?.close()
}
