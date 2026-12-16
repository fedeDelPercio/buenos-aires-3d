import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const tag = process.argv[2] || 'prueba',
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
const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 65000 })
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
  await p.waitForTimeout(470)
  await shot('menu')
  for (let i = 1; i <= 5; i++) {
    await p.click('[data-level="' + i + '"]')
    assert.equal(await p.getAttribute('[data-level="' + i + '"]', 'aria-pressed'), 'true')
  }
  await p.click('[data-level="2"]')
  await p.click('#z-start')
  await wait(() => demo.pulso.z.status.stage === 'fight')
  await shot('horda')
  await wait(() => demo.walkers.some((o) => o.grab?.phase > 0.16))
  const target = await p.evaluate(() => {
    const { p, pulso, walkers } = demo,
      c = walkers.find((o) => o.grab)
    const a = pulso.z.list.find((o) => o.victim === c.civilId)
    const x = (a.x + c.x) * 0.5,
      z = (a.z + c.z) * 0.5
    Object.assign(p, {
      x: x + Math.cos(a.a) * 3.6,
      z: z - Math.sin(a.a) * 3.6,
      a: a.a - Math.PI / 2,
      pitch: -0.215,
    })
    return c.civilId
  })
  await p.waitForTimeout(150)
  await shot('ataque')
  await wait((id) => demo.walkers.some((o) => o.civilId === id && o.down), target)
  await shot('civil')
  await p.evaluate(() => Object.assign(demo.p, { x: 9, z: -81, a: -0.099, pitch: -0.092 }))
  await wait(() => demo.pulso.z.list.some((o) => !o.dead && Math.hypot(o.x - demo.p.x, o.z - demo.p.z) < 5))
  await shot('cerca')
  await wait(() => demo.pulso.z.status.bites > 0)
  await shot('mordida')
  await wait(() => demo.pulso.z.status.stage === 'lost')
  assert.equal(await p.evaluate(() => demo.pulso.z.status.bites), 3)
  await shot('perdida')
  await p.click('#z-retry')
  await p.click('[data-level="5"]')
  await p.click('#z-start')
  await wait(() => demo.pulso.z.list.length >= 20)
  await p.waitForTimeout(550)
  await shot('extremo')
  await p.evaluate(() => {
    const list = demo.pulso.z.list
    let n = 0
    for (const o of list) {
      if (++n > 3) break
      Object.assign(o, {
        x: 9 + (n - 2) * 1.35,
        z: -77 + (n === 2 ? -0.72 : 0),
        a: Math.PI,
        pace: 0.18,
        kind: n - 1,
        bite: 0,
        victim: 0,
        bodyTarget: false,
      })
    }
    demo.p.a = 0
    demo.p.pitch = -0.14
  })
  await p.waitForTimeout(210)
  await shot('modelos')
  await key('q')
  await wait(() => !demo.pulso.active && !demo.pulso.z.list.length)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.click('#z-enter')
  await shot('vertical')
  await p.click('#z-start')
  await wait(() => demo.pulso.z.status.stage === 'fight')
  await shot('vertical-juego')
  await key('q')
  await wait(() => !demo.pulso.active)
  assert.deepEqual(errors, [])
  console.log(
    'OK selección, horda, forcejeo, civil abatido, 3 mordidas, reintento, máxima dificultad, vertical, salida',
  )
} catch (e) {
  console.log(
    await p
      .evaluate(() => [
        demo.pulso.z.status,
        demo.pulso.z.list.length,
        demo.state.mode,
        document.querySelector('#menu').hidden,
      ])
      .catch(() => null),
  )
  await shot('error').catch(() => {})
  throw e
} finally {
  await b.close()
  await vite?.close()
}
