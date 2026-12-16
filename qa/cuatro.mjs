import { traslado } from './traslado.mjs'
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
  p.screenshot({ path: 'qa/cuatro-' + name + '.jpg', timeout: 60000, quality: 92 })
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
  const p = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 0.8 })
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
  const params = '?qa&liviano'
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

  // Two Chrome windows and two independent WebSocket clients using the same
  // public messages. Keep GPU memory bounded on machines with 8 GB of RAM.
  const shotTag = process.env.BA_SITE ? 'web' : 'local'
  // Observe one real peer from different bearings, including a remote district.
  const mark = '#etiquetas span:not([hidden])'
  const bearing = async (a, edge) => {
    await b.evaluate((a) => Object.assign(demo.p, { a, pitch: 0 }), a)
    await b.waitForSelector(mark + '[data-edge="' + edge + '"] svg', { timeout: 6000 })
    const rect = await b.locator(mark + ' svg').boundingBox()
    assert(rect && rect.x >= 0 && rect.x + rect.width < 961 && rect.y >= 0 && rect.y + rect.height < 541)
    console.log('Marca', edge, Math.round(rect.x), Math.round(rect.y), await b.locator(mark).textContent())
  }
  await a.evaluate(() => Object.assign(demo.p, { x: 9, z: -70, a: Math.PI }))
  await b.evaluate(() => Object.assign(demo.p, { x: 9, z: -81, a: 0, pitch: 0 }))
  await until(b, () => Math.abs(demo.p.friends[0].z + 70) < 0.1)
  await bearing(0, 'front')
  assert.equal(await b.locator(mark + ' i').textContent(), 'Cata')
  assert.equal(await b.locator(mark + ' small').textContent(), '11 m')
  await shot(b, 'marca-' + shotTag + '-frente')
  await bearing(Math.PI / 2, 'right')
  await shot(b, 'marca-' + shotTag + '-derecha')
  await bearing(-Math.PI / 2, 'left')
  await bearing(Math.PI, 'bottom')
  await shot(b, 'marca-' + shotTag + '-espalda')
  await traslado(a, 27)
  await until(b, () => demo.p.friends[0].x > 1300)
  await bearing(0, 'left')
  await shot(b, 'marca-' + shotTag + '-lejos')
  assert.match(await b.locator(mark + ' small').textContent(), /km/)
  await traslado(a, 9)
  await key(a, 'e')
  await until(a, () => demo.p.drive && !demo.p.change)
  await until(b, () => demo.p.friends.some((v) => v.drive && !v.exchange))
  await key(a, 'c')
  await key(b, 'n')
  await b.getByRole('button', { name: 'Ir con Cata' }).click()
  await until(b, () => demo.online.prompt().includes('Cata'))
  await b.evaluate(() => {
    const driver = demo.p.friends.find((q) => q.drive)
    // Approach the front passenger side.
    demo.p.x = driver.x - 1.62 * Math.cos(driver.a)
    demo.p.z = driver.z + 1.62 * Math.sin(driver.a)
  })
  await key(b, 'e')
  await until(b, () => demo.p.shared?.seat === 0)
  await until(a, () => demo.online.status.roster.some((q) => q.rideId && q.seat === 0))
  for (const page of [a, b])
    await page.waitForSelector('#etiquetas span:not([hidden]) svg', { state: 'hidden', timeout: 5000 })
  console.log('Acompañante delantero en taxi OK')
  await b.evaluate(() => {
    const room = demo.online.status.room
    window.others = ['Mar', 'Paz'].map((name, i) => {
      const token = crypto.randomUUID().replaceAll('-', '').slice(0, 24)
      const socket = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/jugar')
      const send = () => {
        const o = demo.p.friends.find((q) => q.drive)
        if (!o || socket.readyState !== 1) return
        socket.send(
          JSON.stringify({
            room,
            token,
            q: {
              x: o.x,
              z: o.z,
              y: 1.25,
              a: o.a,
              name,
              space: 'calle',
              avatar: i ? 11 : 6,
              rideId: o.uid,
              seat: 0,
              anySeat: true,
            },
          }),
        )
      }
      socket.onopen = send
      const timer = setInterval(send, 240)
      return {
        leave() {
          clearInterval(timer)
          socket.send(JSON.stringify({ room, token, leave: true }))
          socket.close()
        },
      }
    })
  })
  await until(
    a,
    () =>
      demo.online.status.roster.filter((v) => v.rideId).length === 3 &&
      demo.p.guests.filter((v) => v.seat).length === 3,
  )
  await until(
    b,
    () =>
      demo.online.status.roster.filter((v) => v.rideId).length === 3 &&
      demo.p.guests.filter((v) => v.seat).length === 2,
  )
  const current = (p) =>
    p.evaluate(() =>
      demo.online.status.roster
        .filter((q) => q.rideId)
        .map((q) => q.seat)
        .sort(),
    )
  assert.deepEqual(await current(a), [0, 1, 2])
  assert.deepEqual(await current(b), [0, 1, 2])
  console.log('4 ocupantes, 3 asientos y 2 perspectivas de Chrome OK')
  for (const [who, label, look, pitch] of [
    [b, 'atras', Math.PI, -0.16],
    [a, 'conductor', -2.61, -0.12],
    [b, 'lado', 1.5, -0.16],
    [b, 'frente', 0, -0.095],
  ]) {
    await who.evaluate(([look, pitch]) => Object.assign(demo.p, { look, pitch }), [look, pitch])
    await who.waitForTimeout(340)
    await shot(who, shotTag + '-' + label)
  }
  await a.evaluate(() => Object.assign(demo.p, { look: 0, pitch: 0 }))
  const x0 = await a.evaluate(() => demo.p.x)
  await a.keyboard.down('w')
  await until(a, (x) => demo.p.x > x + 5, x0)
  await a.keyboard.up('w')
  await a.keyboard.down('Space')
  await until(a, () => Math.abs(demo.p.speed) < 0.15)
  await a.keyboard.up('Space')
  await until(b, (x) => demo.p.x > x + 3.6 && demo.online.prompt().includes('Bajar'), x0)
  assert.deepEqual(await current(b), [0, 1, 2])
  await key(b, 'e')
  await until(b, () => !demo.p.shared && demo.camera.near > 0.1)
  await until(a, () => demo.online.status.roster.filter((q) => q.rideId).length === 2)
  console.log('Frenado y descenso OK')
  await b.evaluate(() => window.others.forEach((o) => o.leave()))
  await until(a, () => demo.online.status.roster.length === 2)
  await until(b, () => demo.online.status.roster.length === 2)
  await key(b, 'e')
  await until(b, () => demo.p.shared?.seat === 0)
  await key(a, 'e')
  await until(b, () => !demo.p.shared && demo.camera.near > 0.1)
  console.log('Reingreso y liberación al bajar el conductor OK')
  await traslado(a, 1)
  await traslado(b, 1)
  await until(a, () => !demo.p.drive && demo.p.z < -78)
  await key(a, 'q')
  await until(a, () => demo.pulso.active && !demo.pulso.sim.lower)
  await a.evaluate(() => {
    const { p, walkers } = demo
    const d = (o) => Math.hypot(o.x - p.x, o.z - p.z)
    const target = walkers
      .filter((o) => o.civilId && o.p && o.ready && !o.absent && d(o) < 19)
      .sort((a, b) => Math.abs(d(a) - 7) - Math.abs(d(b) - 7))[0]
    if (!target) throw Error('Falta un peatón en la plaza')
    const aim = () => {
      p.a = Math.atan2(target.x - p.x, target.z - p.z)
      p.pitch = Math.atan2(1.08 - p.y, d(target))
      if (!target.down && demo.pulso.sim.sequence < 4) requestAnimationFrame(aim)
    }
    aim()
  })
  await a.mouse.move(476, 270)
  await a.mouse.down()
  await until(a, () => demo.pulso.sim.sequence >= 1)
  await a.mouse.up()
  await until(a, () => demo.walkers.some((o) => o.down))
  const id = await a.evaluate(() => demo.walkers.find((o) => o.down).civilId)
  await until(b, (id) => demo.walkers.some((o) => o.down && o.civilId === id), id)
  console.log('Coincide en ambos clientes el NPC', id)
  await key(b, 'n')
  await b.click('#salirSala')
  await until(a, () => demo.online.status.roster.length === 1)
  assert.deepEqual(errors, [])
  console.log('Salida de sala y consola limpia')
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
