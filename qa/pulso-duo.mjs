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
const shot = async (p, name) => p.screenshot({ path: 'qa/duo-' + name + '.jpg', timeout: 60000, quality: 92 })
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
  const params = '?qa&liviano&fps'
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
  const invitation = new URL(await a.inputValue('#linkSala'))
  assert(invitation.searchParams.has('fps'))
  assert(invitation.searchParams.has('liviano'))
  const hash = invitation.hash
  await key(a, 'Escape')
  assert.match(hash, /^#sala=[0-9a-f]{24}$/)
  const b = await open(hash)
  await until(a, () => demo.online.status.roster.length === 2)
  await until(b, () => demo.online.status.roster.length === 2)
  console.log('B listo', await state(b))
  await until(b, () => demo.online.status.cityStamp > 0)
  console.log('Tránsito y peatones OK')

  await until(a, () => demo.p.friends[0]?.pulse?.slot === 0)
  await until(b, () => demo.p.friends[0]?.pulse?.slot === 0)
  await key(b, '3')
  await until(a, () => demo.p.friends[0]?.pulse?.slot === 2)
  await b.evaluate(() => Object.assign(demo.p, { x: 7.9, z: -77.4, a: 2.75, pitch: -0.03 }))
  await a.evaluate(() => Object.assign(demo.p, { a: -0.3, pitch: -0.08 }))
  await until(a, () => demo.p.friends[0]?.z > -77.6)
  await shot(a, 'remoto')
  await key(a, 'f')
  await until(b, () => demo.p.friends[0]?.pulse?.stage === 'fight')
  await key(b, 'f')
  await until(b, () => demo.pulso.status.coop && demo.pulso.swarm.remaining === 3)
  await until(a, () => demo.pulso.status.coop)
  console.log(
    'Se unieron',
    await a.evaluate(() => demo.pulso.status.mission),
    await b.evaluate(() => demo.pulso.status.mission),
  )
  await shot(b, 'ronda')
  await b.evaluate(() => {
    const { pulso, p } = demo
    const { sim, swarm } = pulso
    function point() {
      if (pulso.status.wave !== 1 || pulso.status.stage !== 'fight' || pulso.status.score > 0) {
        pulso.press(2, false)
        return
      }
      const t = swarm.targets[0]
      if (t) {
        p.a = Math.atan2(t.x - p.x, t.z - p.z)
        p.pitch = Math.atan2(t.y - p.y, Math.hypot(t.x - p.x, t.z - p.z))
        pulso.press(2, true)
        if (sim.aim === 1 && sim.lock <= 0 && sim.left) {
          pulso.press(0, true)
          pulso.press(0, false)
        }
      }
      requestAnimationFrame(point)
    }
    point()
  })
  await until(a, () => demo.pulso.status.score > 0)
  await until(b, () => demo.pulso.status.score > 0)
  const statusA = await a.evaluate(() => demo.pulso.status),
    statusB = await b.evaluate(() => demo.pulso.status)
  assert.equal(statusA.mission, statusB.mission)
  assert.equal(statusA.score, statusB.score)
  assert.equal(statusA.shots, 0)
  assert(statusB.shots > 0)
  console.log('El invitado derribó un dron. Puntaje compartido', statusA.score)
  await key(a, 'q')
  await until(b, () => demo.pulso.status.stage === 'free' && demo.pulso.swarm.remaining === 0)
  await key(b, 'q')
  await until(a, () => !demo.p.friends[0]?.pulse)
  await until(b, () => !demo.p.friends[0]?.pulse)
  console.log('Fin de ronda y regreso al modo libre OK')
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
