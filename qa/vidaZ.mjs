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
const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 30000 })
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
  await p.goto(url + '?qa&liviano', { waitUntil: 'commit', timeout: 75000 })
  await p.waitForFunction(() => window.demo?.pulso && demo.state.time > 0.5, null, { timeout: 160000 })
  const pos = () => p.evaluate(() => [demo.p.x, demo.p.z])
  let start = await pos()
  for (const k of ['2', 'Numpad3', '1', '0', '4', '5', '6', '7', '8', '9']) {
    await key(k)
    assert.deepEqual(await pos(), start)
    if (/^[123]$/.test(k.at(-1)))
      assert.equal(await p.evaluate(() => demo.pulso.sim.pending), Number(k.at(-1)) - 1)
  }
  await key('q')
  await key('z')
  await p.click('[data-level="1"]')
  await p.click('#z-start')
  await wait(() => demo.pulso.z.status.stage === 'fight' && demo.pulso.z.list.some((o) => o.kind === 3))
  const mission = await p.evaluate(() => {
    const { p, state, pulso } = demo
    Object.assign(state, { auto: false, sky: 0, hour: 15.3 })
    Object.assign(p, { x: 9, z: -81, a: 0, pitch: -0.14 })
    for (const o of pulso.z.list) {
      o.pace = 0.01
      if (o.kind === 3) Object.assign(o, { x: p.x, z: p.z + 3.5, a: Math.PI, victim: 0, bite: 0 })
    }
    return pulso.z.status.mission
  })
  await wait(() => document.querySelector('#z-trapito').textContent.includes('trapito'))
  await p.waitForTimeout(350)
  await shot('trapito')
  async function bite() {
    await p.evaluate(() => {
      const { p, pulso } = demo
      const o = pulso.z.list.find((q) => !q.dead && q.kind === 3)
      Object.assign(o, { x: p.x, z: p.z + 0.75, victim: 0, bite: 0, rest: 0 })
    })
    await wait(() => demo.pulso.z.status.bites === 1)
    await p.evaluate(() => {
      const { p, pulso } = demo
      for (const o of pulso.z.list)
        if (!o.dead) Object.assign(o, { x: p.x + 15 + o.id, z: p.z - 15, pace: 0.02, victim: 0, bite: 0 })
    })
  }
  await bite()
  await key('m')
  await p.click('#dest [data-to="2"]')
  await wait(() => document.querySelector('#interact').textContent.includes('Entrar'))
  await key('e')
  await wait(() => demo.p.indoors && document.querySelector('#interact').textContent.includes('porción'))
  async function eat(kind, hurt) {
    await key('e')
    await wait((k) => demo.hands.ready() && demo.hands.status.held === k, kind)
    assert.equal(await p.evaluate(() => demo.pulso.z.status.bites), hurt)
    await p.waitForSelector('#consume:visible', { timeout: 4000 })
    await shot(kind + (hurt ? '' : '-tope'))
    if (kind === 'pizza') await p.mouse.click(612, 372)
    else await key('Space')
    await wait(() => !demo.hands.carrying && !demo.pulso.z.status.bites)
    if (hurt) await shot(kind + '-vida')
    assert.equal(await p.evaluate(() => demo.pulso.z.status.mission), mission)
  }
  await eat('pizza', 1)
  await key('m')
  await p.click('[data-cat="comer"]')
  assert.equal(await p.locator('#dest [data-to]:visible').count(), 12)
  await p.waitForTimeout(250)
  await shot('consumir')
  await p.locator('#dest [data-to]:visible').filter({ hasText: 'Al lado de Güerrín' }).click()
  await wait(() => demo.eventPrompt('cafe'))
  await bite()
  await eat('cafe', 1)
  await wait(() => demo.eventPrompt('cafe'))
  await eat('cafe', 0)
  assert.equal(await p.evaluate(() => demo.pulso.z.status.meals), 2)
  for (const [i, name] of [
    'Parque de los Arcos',
    'Paseo del Faro',
    'Plaza del Tango',
    'Jardín del Sol',
  ].entries()) {
    await key('m')
    await p.click('[data-cat="barrios"]')
    if (!i) {
      await p.waitForTimeout(250)
      await shot('mapa14')
    }
    await p.locator('#dest [data-to]:visible').filter({ hasText: name }).click()
    await wait(() => Math.max(Math.abs(demo.p.x), Math.abs(demo.p.z)) > 1100)
    await p.waitForTimeout(460)
    await shot('zona' + i)
    if (!i) {
      await p.evaluate(() => Object.assign(demo.p, { x: -251, z: -1294, a: 0, pitch: 0.19 }))
      await p.waitForTimeout(400)
      await shot('arcos')
    }
    console.log(name, await pos(), 'FPS', await p.evaluate(() => Math.round(demo.state.fps)))
    assert.equal(await p.evaluate(() => demo.pulso.z.status.mission), mission)
  }
  assert.deepEqual(errors, [])
  console.log('OK teclado, superzombi, compras y curación en Güerrín y café, tope, ampliación y mapa')
} catch (e) {
  console.log(
    await p
      .evaluate(() => [
        demo.pulso.z.status,
        demo.hands.status,
        demo.state.mode,
        demo.p.x,
        demo.p.z,
        demo.eventPrompt('cafe'),
        document.querySelector('#interact')?.textContent,
      ])
      .catch(() => null),
  )
  await shot('error').catch(() => {})
  throw e
} finally {
  await b.close()
  await vite?.close()
}
