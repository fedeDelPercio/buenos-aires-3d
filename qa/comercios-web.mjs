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
const errors = []
let vite
const page = await browser.newPage({ viewport: { width: 864, height: 486 } })
const prefix = process.argv[2] || 'v9'
const shot = async (name, wait = 113) => {
  await page.waitForTimeout(wait)
  await page.screenshot({
    path: 'qa/rev-' + prefix + '-local-' + name + '.jpg',
    quality: 94,
    timeout: 80000,
  })
  console.log(name, await page.evaluate(() => [demo.shops.prompt(), Math.round(demo.state.fps)]))
}
const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 79000 })
const press = (k) => page.keyboard.press(k)
const hold = async (k, f, arg) => {
  await page.keyboard.down(k)
  try {
    await until(f, arg)
  } finally {
    await page.keyboard.up(k)
  }
}
const funds = () => page.evaluate(() => demo.state.wallet.balance)
const entry = async (i, kind, tag) => {
  await page.evaluate((i) => demo.go(i), i)
  await until(() => demo.shops.prompt().startsWith('Entrar'))
  console.log(tag, await page.evaluate(() => demo.shops.prompt()))
  if (tag !== 'mc') await shot(tag + '-calle', 328)
  await press('e')
  await until((kind) => demo.shops.status.place === kind, kind)
  await shot(tag, 510)
}
const buy = async (kind, price) => {
  const cost = await funds()
  await press('e')
  await until(() => demo.hands.status.mode === 'buy')
  await until(() => demo.hands.status.order > 1.33)
  await shot(kind + '-entrega', 10)
  await until((kind) => demo.hands.status.mode === kind, kind)
  await shot(kind, 340)
  assert.equal(await funds(), cost - price)
  assert.equal(await page.evaluate(() => demo.shops.prompt()), '')
  await page.mouse.click(720, 342)
  await until(() => demo.hands.status.mode === 'idle')
  assert.equal(await page.evaluate(() => demo.hands.status.held), '')
  console.log(kind, 'compra y consumo OK', await funds())
}
const exit = async () => {
  await hold('s', () => demo.shops.prompt() === 'Salir a la calle')
  await press('e')
  await until(() => !demo.shops.inside)
  assert(!(await page.evaluate(() => demo.walkers.some((a) => a.x < -2190 && a.x > -2210))))
  console.log('Salida OK')
}
try {
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text())
      console.error(msg.text().slice(-800))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  let url = process.argv[3] || pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  if (url === 'vite') {
    const { createServer } = await import('vite')
    vite = await createServer({ server: { host: '127.0.0.1', port: 5221, hmr: false, watch: null } })
    await vite.listen()
    url = vite.resolvedUrls.local[0] + '?qa'
  }
  await page.goto(url, { waitUntil: 'commit', timeout: 140000 })
  await page.waitForFunction(() => !!window.demo?.shops, null, { timeout: 280000 })
  // The renderer finishes compiling all world shaders on the first few frames.
  await page.waitForFunction(() => demo.state.time > 0.2, null, { timeout: 195000 })
  assert.equal(await page.evaluate(() => demo.shops.destinations.length), 11)
  await entry(3, 'burger', 'mc')
  await hold('w', () => demo.shops.status.z > 6.19)
  await buy('burger', 5500)
  await exit()
  await entry(12, 'kiosco', 'kiosco')
  await hold('w', () => demo.shops.status.z > 3.88)
  await buy('chocolate', 1500)
  await hold('d', () => demo.shops.status.x < -0.91)
  await buy('soda', 1800)
  await exit()
  await entry(5, 'teatro', 'nacional')
  await hold('w', () => demo.shops.status.z > 3.79)
  const balance = await funds()
  await press('e')
  await until(() => demo.shops.status.place === 'platea')
  assert.equal(await funds(), balance - 6000)
  await shot('telon', 394)
  await until(() => demo.shops.status.elapsed > 3.45)
  await shot('platea')
  await press('e')
  await until(() => demo.shops.status.seated)
  await shot('butaca')
  await press('e')
  await until(() => !demo.shops.status.seated)
  await hold('w', () => demo.shops.status.z > 12.62)
  await shot('baile')
  await exit()
  await entry(15, 'teatro', 'broadway')
  await hold('w', () => demo.shops.status.z > 3.78)
  await press('e')
  await until(() => demo.shops.status.place === 'platea' && demo.shops.status.elapsed > 3.11)
  await shot('swing')
  await traslado(page, 1)
  await until(() => !demo.shops.inside && demo.p.x > -100)
  console.log('Plateas, dos funciones, cambio de destino y salida OK. Errores', errors.length)
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(error.message.slice(0, 650))
  await shot('error').catch(() => {})
  console.error(await page.evaluate(() => window.demo?.shops?.status).catch(() => null))
  throw error
} finally {
  await browser.close()
  await vite?.close()
}
