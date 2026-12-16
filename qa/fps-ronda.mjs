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
  const page = await browser.newPage({ viewport: { width: 980, height: 552 } })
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
  url += (url.includes('?') ? '&' : '?') + 'qa&fps'
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 90000 })
  console.log('Escena lista')

  const wait = async (fn) => page.waitForFunction(fn, null, { timeout: 110000 })
  const key = (k) => page.keyboard.press(k)
  const shot = (n) => page.screenshot({ path: 'qa/ronda-' + tag + '-' + n + '.jpg', quality: 94 })
  await wait(() => demo.pulso.sim.lower === 0)
  console.log(
    'Rayos',
    await page.evaluate(() => {
      const { terrain } = demo.pulso,
        vec = demo.camera.position.clone()
      function test(x, y, z, X, Y, Z) {
        const a = vec.clone().set(x, y, z),
          d = vec.clone().set(X, Y, Z).sub(a).normalize()
        const t = performance.now(),
          { dist, kind } = terrain(a, d)
        return [dist.toFixed(2), kind, (performance.now() - t).toFixed(2)]
      }
      const ground = test(9, 2, -81, 9, 0, -81),
        monument = test(9, 2, -81, 0, 21, 0)
      if (!ground[1] || !monument[1]) throw Error(JSON.stringify({ ground, monument }))
      return { ground, monument }
    }),
  )
  await key('3')
  await key('f')
  await wait(() => demo.pulso.status.stage === 'fight')
  await page.evaluate(() => {
    window.trace = []
    let last = 0
    const { p, pulso } = demo
    function play() {
      const { stage, wave, hp } = pulso.status
      if (['lost', 'won', 'free'].includes(stage)) return
      const { sim, swarm } = pulso
      const t = swarm.targets[0]
      if (t) {
        const dx = t.x - p.x,
          dz = t.z - p.z
        p.a = Math.atan2(dx, dz)
        p.pitch = Math.atan2(t.y - p.y, Math.hypot(dx, dz))
      }
      if (wave !== last && t) {
        window.trace.push([wave, hp, sim.sequence])
        last = wave
      }
      pulso.press(2, !!t)
      if (t && sim.aim === 1 && sim.reload < 0 && sim.lock <= 0 && sim.left > 0) {
        pulso.press(0, true)
        pulso.press(0, false)
      }
      requestAnimationFrame(play)
    }
    play()
  })
  await wait(() => demo.pulso.status.wave === 5 || demo.pulso.status.stage === 'lost')
  console.log('Oleadas', await page.evaluate(() => window.trace))
  await wait(() => demo.pulso.swarm.targets.some((q) => q.kind === 2) || demo.pulso.status.stage === 'lost')
  await shot('final')
  await wait(() => ['won', 'lost'].includes(demo.pulso.status.stage))
  const result = await page.evaluate(() => demo.pulso.status)
  console.log('Resultado', result)
  await shot('score')
  assert.equal(result.stage, 'won')
  assert.equal(result.kills, 23)
  await key('f')
  await wait(() => demo.pulso.status.stage === 'fight')
  await wait(() => demo.pulso.status.stage === 'lost')
  await shot('derrota')
  await key('q')
  await wait(() => !demo.pulso.active)
  await key('q')
  await wait(() => demo.pulso.active)
  assert.equal(await page.evaluate(() => demo.pulso.status.best), result.score)
  await page.keyboard.down('c')
  await wait(() => demo.camera.position.y < 1.25)
  await page.keyboard.up('c')
  await wait(() => demo.camera.position.y > 1.68)
  await key('Space')
  await wait(() => demo.camera.position.y > 1.99)
  await key('m')
  await wait(() => demo.state.mode === 'mapPanel')
  await key('Escape')
  await traslado(page, 4)
  await wait(() => !demo.pulso.active && demo.camera.fov > 60)
  assert.deepEqual(errors, [])
  console.log('OK · récord, derrota, reintento, agacharse, salto y viaje rápido')
} finally {
  await browser.close()
  await vite?.close()
}
