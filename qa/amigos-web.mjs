import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import assert from 'node:assert/strict'
const url = process.env.BA_SITE || 'http://127.0.0.1:5277/'
const site = process.env.BA_SITE ? null : host()
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: [
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ],
})
const errors = [],
  pages = []
const shot = async (p, name) =>
  p.screenshot({ path: 'qa/multi-' + name + '.jpg', timeout: 60000, quality: 92 })
const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 115000 })
const key = (page, k) => page.keyboard.press(k)
const state = (p) =>
  p.evaluate(() => {
    const { p, state, online } = demo
    return {
      x: p.x,
      z: p.z,
      t: state.time,
      fps: Math.round(state.fps),
      mode: state.mode,
      drive: p.drive,
      bus: p.bus,
      seat: p.shared?.seat,
      hour: state.hour,
      net: online.status.transport,
      n: online.status.roster.length,
      prompt: online.prompt(),
      aim: document.getElementById('interact').innerText,
      users: online.status.roster.map((q) => [q.name, q.x, q.z, q.space, q.rideId, q.car?.id]),
    }
  })
async function open(hash = '') {
  const p = await browser.newPage({ viewport: { width: 864, height: 486 }, deviceScaleFactor: 0.69 })
  pages.push(p)
  await p.addInitScript(() => {
    const base = window.WebSocket
    window.WebSocket = class extends base {
      constructor(...args) {
        super(...args)
        window.qaWire = this
      }
    }
  })
  p.on('pageerror', (e) => {
    console.log('error', e.message, e.stack?.slice(0, 300))
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log('console', m.text().slice(-180))
  })
  const params = process.argv.includes('--liviano') ? '?qa&liviano' : '?qa'
  await p.goto(url + params + hash, { waitUntil: 'commit', timeout: 95000 })
  await p.waitForFunction(() => !!window.demo, null, { timeout: 200000 })
  await p.evaluate(() => {
    demo.state.quality = 0.76
    window.dispatchEvent(new Event('resize'))
  })
  await until(p, () => demo.state.time > 1)
  return p
}
try {
  const a = await open()
  console.log('A listo', await state(a))
  await key(a, 'n')
  await a.fill('#apodo', 'Cata')
  await a.click('#crearSala')
  await until(a, () => demo.online.status.uid)
  await shot(a, 'sala')
  const hash = new URL(await a.inputValue('#linkSala')).hash
  await key(a, 'Escape')
  assert.match(hash, /^#sala=[0-9a-f]{24}$/)
  const b = await open(hash)
  await until(a, () => demo.online.status.roster.length === 2)
  await until(b, () => demo.online.status.roster.length === 2)
  console.log('B listo', await state(b))
  await until(b, () => demo.online.status.cityStamp > 0)
  console.log('Tránsito y peatones OK')
  await key(b, 'y')
  await b.fill('#apodo', 'Mateo')
  await b.fill('#mensaje', 'Nos vemos al lado del taxi')
  await key(b, 'Enter')
  await until(a, () => document.getElementById('historial').textContent.includes('Nos vemos'))
  await b.evaluate(() => demo.pose(9, 1.71, -76, 9, 1.25, -81, 9))
  await until(a, () => demo.p.friends.some((q) => q.name === 'Mateo' && Math.abs(q.z + 76) < 0.05))
  await shot(b, 'amiga')
  await key(a, 'l')
  await until(b, () => Math.abs(demo.state.hour - demo.online.status.roster[0].hour) < 0.08)
  console.log('Chat, caminata y hora OK')
  await key(a, '9')
  await until(a, () => demo.p.x < -360)
  await key(a, 'e')
  await until(a, () => demo.p.drive && !demo.p.change)
  await until(b, () => demo.p.friends.some((q) => q.drive && !q.exchange))
  await key(b, 'n')
  await b.getByRole('button', { name: 'Ir con Cata' }).click()
  await until(b, () => demo.online.prompt().includes('Cata'))
  await shot(b, 'taxi')

  await key(b, 'e')
  await until(b, () => !!demo.p.shared)

  await until(a, () => demo.online.status.roster.some((q) => !!q.rideId))
  console.log('Acompañante OK', await state(b))
  await shot(b, 'pasajero')
  const x0 = (await state(a)).x
  await a.keyboard.down('w')
  await until(a, (x) => demo.p.x > x + 5, x0)
  await a.keyboard.up('w')
  await a.keyboard.down('Space')
  await until(a, () => Math.abs(demo.p.speed) < 0.15)
  await a.keyboard.up('Space')
  await until(b, (x) => demo.p.x > x + 4 && demo.online.prompt().includes('Bajar'), x0)
  await key(b, 'e')
  await until(b, () => !demo.p.shared)
  console.log('Viaje y bajada OK', await state(b))
  for (const p of pages) await key(p, '1')
  await key(a, 'g')
  await a.fill('#clave', 'muchachos')
  await key(a, 'Enter')
  await until(b, () => demo.fiesta.active)
  await until(a, () => demo.fiesta.status.t > 0)
  await until(b, () => demo.fiesta.status.t > 0)
  await key(b, 'f')
  await until(a, () => demo.p.friends[0]?.flag)
  await shot(b, 'mundial')
  await key(b, 'g')
  await b.fill('#clave', 'muchachos')
  await key(b, 'Enter')
  await until(a, () => !demo.fiesta.active)
  console.log('Mundial compartido OK')
  if (process.argv.includes('--extras')) {
    await key(a, '8')
    await key(a, 'e')
    await until(a, () => !!demo.p.transit)
    await key(a, 'e')
    await until(a, () => demo.p.drive && demo.p.bus)
    await until(b, () => demo.p.friends.some((q) => q.bus && q.drive))
    await key(b, 'n')
    await b.getByRole('button', { name: 'Ir con Cata' }).click()
    await until(b, () => demo.online.prompt().includes('Cata'))
    await key(b, 'e')
    await until(b, () => demo.p.shared?.bus)
    await until(a, () => demo.online.status.roster.some((q) => !!q.rideId))
    await shot(b, 'colectivo')
    await key(a, '4')
    await until(b, () => !demo.p.shared)
    console.log('Colectivo y salida al dejar el volante OK')
    await key(a, 'e')
    await until(a, () => demo.shops.inside && demo.p.friends.length === 0)
    await key(b, '4')
    await key(b, 'e')
    await until(b, () => demo.shops.inside && demo.p.friends.length === 1)
    await b.keyboard.down('w')
    await until(b, () => demo.p.z > 3.6)
    await b.keyboard.up('w')
    await until(a, () => demo.p.friends[0]?.z > 3)
    await shot(a, 'mc')
    console.log('Sala en el local y aislamiento entre espacios OK')
    for (const page of pages) {
      await key(page, '0')
      await key(page, 'e')
    }
    const all = (fn) => Promise.all(pages.map((p) => until(p, fn)))
    await all(() => demo.metro.status.phase === 'gate')
    for (const page of pages) await key(page, 'e')
    await all(() => demo.metro.status.doors > 0.9)
    for (const page of pages) await key(page, 'e')
    await all(() => demo.metro.status.phase === 'moving' && demo.p.friends.length === 1)
    await shot(a, 'subte')
    await all(() => demo.metro.status.station === 'uruguay')
    console.log('Subte dos viajeros a Uruguay OK')
    for (const page of pages) await key(page, '1')
  }
  const id = await b.evaluate(() => demo.state.uid)
  await b.evaluate(() => window.qaWire.close())
  await until(b, () => demo.online.status.transport === 'HTTP')
  await b.context().setOffline(true)
  await b.waitForTimeout(2250)
  await b.context().setOffline(false)
  await key(b, '3')
  await until(a, (id) => demo.p.friends.some((q) => q.uid === id && q.x < -390), id)
  await until(b, () => demo.online.status.transport === 'WebSocket' && demo.online.status.lag < 1400)
  console.log('Reconexión OK')
  await key(b, 'n')
  await b.click('#salirSala')
  await until(a, () => demo.online.status.roster.length === 1 && demo.p.friends.length === 0)
  console.log('Salida OK', errors)
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(String(e).slice(0, 600))
  for (const [i, p] of pages.entries()) {
    console.log(await p.evaluate(() => document.getElementById('historial')?.textContent).catch(() => ''))
    console.log(await state(p).catch(() => null))
    await shot(p, 'err-' + i).catch(() => null)
  }
  throw e
} finally {
  await browser.close()
  site?.close()
}
