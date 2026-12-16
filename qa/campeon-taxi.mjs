import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const errors = []
let vite
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    if (m.type() === 'error') console.log(m.text().slice(-850))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = process.env.BA_SITE
    ? process.env.BA_SITE + '?qa'
    : pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  if (process.argv[3] === 'vite') {
    vite = await (
      await import('vite')
    ).createServer({ server: { host: '127.0.0.1', port: 5266, hmr: false } })
    await vite.listen()
    url = vite.resolvedUrls.local[0] + '?qa'
  }
  await page.goto(url, { waitUntil: 'commit', timeout: 165000 })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 220000 })

  let snap = async (name, t = 150) => {
    await page.waitForTimeout(t)
    await page.screenshot({ path: 'qa/rev-' + name + '.jpg', quality: 92 })
  }
  let key = (k) => page.keyboard.press(k)

  const until = (fn, arg, timeout = 45000) => page.waitForFunction(fn, arg, { timeout })
  const status = () =>
    page.evaluate(() => [
      demo.state.fps,
      demo.p.x,
      demo.p.z,
      document.querySelector('#interact').innerText,
      document.querySelector('#eventUse').innerText,
      demo.state.wallet.balance,
      demo.cab.status.phase,
      demo.fiesta.status,
    ])

  const suffix = process.argv[2] || 'a'
  const shot = async (name, delay = 130) => {
    await snap('v9-' + suffix + '-' + name, delay)
    console.log(name, await status())
  }
  async function clave(id) {
    await key('g')
    await page.waitForSelector('#clave')
    await page.keyboard.type(id)
    await key('Enter')
  }
  await shot('jardin')
  await clave('nada')
  await page.waitForSelector('#codeStatus:text("Código desconocido")')
  await page.locator('#clave').fill(' Muchachos ')
  await key('Enter')
  await until(() => demo.fiesta.active)
  await shot('penal')
  await until(() => demo.fiesta.status.t > 1, null, 90000)
  await shot('gol')
  await key('f')
  await until(() => demo.fiesta.status.flag)
  await shot('bandera')
  await key('Space')
  await key('f')
  await until(() => !demo.fiesta.status.flag)
  await until(() => demo.fiesta.status.t > 12, null, 90000)
  await shot('fiesta')
  await key('2')
  await shot('plaza')
  await page.evaluate(() => demo.pose(-31, 1.71, 0, 6, 13, 5, 22))
  await shot('noche', 700)
  await clave('muchachos')
  await until(() => !demo.fiesta.active)
  await key('m')
  await shot('mapa')
  await key('9')
  await shot('taxi', 523)
  await key('e')
  await until(() => demo.p.drive && !demo.p.change)
  await shot('habilitar')
  await key('f')
  await shot('sube')
  await until(() => demo.cab.status.phase === 'ride')
  await key('c')
  await shot('cabina')
  await key('c')
  await page.keyboard.down('w')
  await until(() => demo.p.x >= -356)
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await until(() => Math.abs(demo.p.speed) < 0.05)
  await page.keyboard.up('Space')
  await shot('freno')
  if ((await status())[1] < -350) {
    await page.keyboard.down('w')
    await until(() => demo.p.x >= -348)
    await page.keyboard.up('w')
    await page.keyboard.down('Space')
    await until(() => Math.abs(demo.p.speed) < 0.05)
    await page.keyboard.up('Space')
  }
  await until(() => demo.state.wallet.balance > 30000)
  await shot('pago')
  console.log('OK', errors)

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
  await vite?.close()
}
