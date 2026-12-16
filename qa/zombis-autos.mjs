import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const tag = 'ruta-' + (process.argv[2] || 'prueba'),
  errors = []
let vite
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', (e) => {
  console.log(e.stack?.slice(0, 500))
  errors.push(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.text().slice(-700))
    errors.push(m.text())
  }
})
const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 120000 })
const shot = async (n) => {
  await p.screenshot({ path: 'qa/zombis-' + tag + '-' + n + '.jpg', quality: 95, timeout: 40000 })
  console.log(n)
}
const key = (k) => p.keyboard.press(k)
try {
  let url = process.argv[3] || pathToFileURL('Buenos Aires.html').href
  if (url === 'vite') {
    const { createServer } = await import('vite')
    vite = await createServer({ server: { host: '127.0.0.1', port: 5272, hmr: false, watch: null } })
    await vite.listen()
    url = vite.resolvedUrls.local[0]
  }
  await p.goto(url + '?qa&zombis&liviano', { waitUntil: 'commit', timeout: 75000 })
  await wait(() => window.demo?.pulso && demo.state.mode === 'brote')
  await p.click('[data-level="2"]')
  await p.click('#z-start')
  await wait(() => demo.pulso.z.status.mission && demo.vehicles.some((v) => v.netId === 9700))
  const mission = await p.evaluate(() => demo.pulso.z.status.mission)
  await shot('inicio')
  async function approach(id) {
    await p.evaluate((id) => {
      const { p, vehicles } = demo
      const v = vehicles.find((v) => v.netId === id)
      Object.assign(p, {
        x: v.x + 1.87 * Math.cos(v.a),
        z: v.z - 1.87 * Math.sin(v.a),
        a: v.a - Math.PI / 2,
        pitch: -0.18,
      })
    }, id)
    await wait((id) => demo.nearest(demo.p)?.netId === id, id)
    await wait(() => document.querySelector('#interact').offsetWidth > 0)
    await key('e')
    await wait(() => demo.p.drive && !demo.p.change)
    assert.equal(await p.evaluate(() => demo.p.car.netId), id)
    assert.equal(await p.evaluate(() => demo.pulso.z.status.mission), mission)
  }
  await approach(9700)
  await wait(() => demo.pulso.z.status.carHP === 100)
  await shot('auto')
  await key('c')
  await wait(() => demo.camera.position.y < 1.8)
  await shot('cabina')
  assert.equal(await p.getAttribute('#hud', 'data-hands'), 'wheel')
  await key('c')
  await wait(() => demo.pulso.z.status.stage === 'fight' && demo.pulso.z.list.length >= 6)
  // Positions only. Real movement, attacks, damage, boarding and ejection.
  await p.evaluate(() => {
    const { p, pulso } = demo
    const q = pulso.z.list.find((o) => !o.dead && !o.bite && !o.victim)
    Object.assign(q, {
      x: p.x + 7 * Math.sin(p.a),
      z: p.z + 7 * Math.cos(p.a),
      a: p.a + Math.PI,
      bodyTarget: false,
      prey: null,
    })
  })
  await p.keyboard.down('w')
  await wait(() => demo.pulso.z.status.crushed >= 1)
  await p.keyboard.up('w')
  await p.keyboard.down('Space')
  await wait(() => Math.abs(demo.p.speed) < 0.1)
  await p.keyboard.up('Space')
  await shot('impacto')
  const life = await p.evaluate(() => demo.pulso.z.status.carHP)
  assert(life > 0 && life < 100)
  await key('e')
  await wait(() => !demo.p.drive && !demo.p.change && demo.pulso.z.status.carHP === null)
  await approach(9700)
  assert((await p.evaluate(() => demo.pulso.z.status.carHP)) <= life)
  console.log('OK teclas E/C/W, atropello, freno, persistencia de daño', life)
  await p.evaluate(() => {
    const { p, pulso } = demo
    for (const [i, q] of pulso.z.list.filter((o) => !o.dead).entries()) {
      Object.assign(q, {
        x: p.x + (i % 2 ? 1 : -1) * 1.49,
        z: p.z - 1.9 + 0.94 * Math.floor(i / 2),
        bodyTarget: false,
        prey: null,
        bite: 0,
        victim: 0,
      })
    }
  })
  await wait(() => demo.pulso.z.status.carHP <= 36 && demo.pulso.z.status.carHP > 0)
  await shot('asedio')
  await wait(() => demo.pulso.z.status.carHP === 0)
  assert.equal(await p.evaluate(() => demo.p.speed), 0)
  await shot('motor')
  await wait(() => !demo.p.drive && !demo.p.change && demo.pulso.z.status.carHP === null)
  assert.equal(await p.evaluate(() => demo.pulso.z.health(demo.vehicles.find((o) => o.netId === 9700))), 0)
  await key('e')
  assert.equal(await p.evaluate(() => !!demo.p.change), false)
  await shot('escape')
  console.log('OK asedio, motor en 0%, expulsión y bloqueo de la chatarra')
  await approach(9701)
  assert.equal(await p.evaluate(() => demo.pulso.z.status.carHP), 100)
  await key('q')
  await wait(() => !demo.pulso.z.active)
  await key('z')
  await p.click('[data-level="1"]')
  await p.click('#z-start')
  await wait(() => !!demo.pulso.z.status.mission && !demo.p.drive)
  const counts = await p.evaluate(() =>
    [9700, 9701].map((id) => demo.vehicles.filter((v) => v.netId === id).length),
  )
  assert.deepEqual(counts, [1, 1])
  await key('m')
  await p.waitForSelector('#big')
  await p.click('[data-cat="barrios"]')
  assert.equal(await p.locator('#dest [data-to]:visible').count(), 8)
  await shot('mapa')
  const id2 = await p.evaluate(() => demo.pulso.z.status.mission)
  const points = [
    ['norte', 139, -874.35, 'Parque del Norte'],
    ['sur', -137.5, 775.4, 'Feria del Sur'],
    ['oeste', -884, 5.4, 'Mercado del Oeste'],
    ['este', 884, -116.35, 'Distrito del Río'],
  ]
  for (const [name, x, z, title] of points) {
    if (name !== 'norte') await key('m')
    await p.locator('#dest [data-to]:visible').filter({ hasText: title }).click()
    const time = await p.evaluate(() => {
      const { state } = demo
      Object.assign(state, { hour: 15.7, auto: false, sky: 0, rain: 0 })
      return state.time
    })
    await wait((t) => demo.state.time > t + 0.55, time)
    await shot(name)
    assert.equal(await p.evaluate(() => demo.pulso.z.status.mission), id2)
    const stats = await p.evaluate(() => [
      demo.p.x,
      demo.p.z,
      demo.closest(demo.p.x, demo.p.z).road.name,
      Math.round(demo.state.fps),
      demo.renderer.info.render.triangles,
    ])
    console.log(name, stats)
    assert(Math.hypot(stats[0] - x, stats[1] - z) < 1)
  }
  await wait(
    () =>
      demo.pulso.z.status.stage === 'fight' &&
      demo.pulso.z.list.some((o) => Math.hypot(o.x - demo.p.x, o.z - demo.p.z) < 15),
  )
  await shot('barrio-horda')
  await wait(() => demo.pulso.z.status.bites > 0)
  assert.equal(await p.evaluate(() => demo.pulso.z.status.mission), id2)
  assert.equal(await p.evaluate(() => demo.pulso.z.status.stage), 'fight')
  await key('q')
  await wait(() => !demo.pulso.active)
  assert.deepEqual(errors, [])
  console.log('OK reintento desde el auto, cuatro barrios, mapa y persecución fuera de la plaza')
} catch (e) {
  console.error(
    await p
      .evaluate(() => {
        const { p, state, pulso } = demo
        return [
          state.mode,
          state.time,
          p.x,
          p.z,
          p.speed,
          p.drive,
          p.change?.t,
          pulso.z.status,
          document.querySelector('#interact').textContent,
        ]
      })
      .catch(() => null),
  )
  await shot('error').catch(() => {})
  throw e
} finally {
  await b.close()
  await vite?.close()
}
