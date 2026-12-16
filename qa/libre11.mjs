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
  const page = await browser.newPage({ viewport: { width: 1080, height: 608 } })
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
  url += (url.includes('?') ? '&' : '?') + 'qa'
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 90000 })
  console.log('Escena lista')

  const wait = async (fn) => page.waitForFunction(fn, null, { timeout: 48000 })
  const key = (k) => page.keyboard.press(k)

  const shot = async (n) => page.screenshot({ path: 'qa/libre11-' + tag + '-' + n + '.jpg', quality: 94 })
  await wait(() => demo.state.time > 0.3)
  await page.mouse.move(540, 304)
  await page.mouse.wheel(0, 120)
  await wait(() => demo.pulso.active && demo.pulso.sim.slot === 1)
  await key('q')
  await wait(() => !demo.pulso.active)
  await page.click('#p-open')
  await wait(() => demo.state.mode === 'equipo')
  await shot('selector')
  await page.click('[data-gear="0"]')
  await wait(() => demo.pulso.sim.lower === 0 && demo.pulso.active)
  const target = await page.evaluate(() => {
    const { p, walkers } = demo
    const list = walkers.filter(
      (o) =>
        o.civilId &&
        o.ready &&
        o.p &&
        !o.absent &&
        !o.invisible &&
        !o.seat &&
        Math.abs(o.x - 9) < 13 &&
        Math.abs(o.z + 81) < 20,
    )
    const dist = (o) => Math.hypot(o.x - p.x, o.z - p.z)
    const nearest = list.sort((a, b) => Math.abs(dist(a) - 7) - Math.abs(dist(b) - 7))[0]
    if (!nearest) throw Error('Sin peatones cerca')
    window.actor = nearest
    window.before = walkers.filter((o) => o.civilId && dist(o) < 25).map((o) => [o, o.x, o.z])
    const aim = () => {
      p.a = Math.atan2(nearest.x - p.x, nearest.z - p.z)
      p.pitch = Math.atan2(1.05 - p.y, dist(nearest))
      if (!nearest.down && demo.pulso.sim.sequence < 4) requestAnimationFrame(aim)
    }
    aim()
    return [nearest.civilId, dist(nearest), list.length]
  })
  console.log('NPC', target)
  await shot('paseo')
  await page.mouse.down()
  await wait(() => demo.pulso.sim.sequence > 0)
  await page.mouse.up()
  console.log(
    await page.evaluate(() => ({
      stage: demo.pulso.status.stage,
      down: !!actor.down,
      flee: demo.walkers.filter((o) => o.flee).length,
    })),
  )
  await wait(() => !!actor.down && actor.fall > 0.42)
  await shot('caida')
  await wait(() => actor.fall === 1 && actor.fallTime > 1)
  const results = await page.evaluate(() => ({
    moved: before.filter(([o, x, z]) => o.flee && Math.hypot(o.x - x, o.z - z) > 1).length,
    mission: demo.pulso.status.mission,
  }))
  await shot('huida')
  console.log(results)
  assert.equal(results.mission, '')
  assert(results.moved > 0)
  await key('q')
  await wait(() => !demo.pulso.active)
  await traslado(page, 9)
  await key('e')
  await wait(() => demo.p.drive && !demo.p.change)
  await key('Tab')
  await wait(() => demo.state.mode === 'equipo')
  await shot('preparar')
  await key('3')
  assert.equal(await page.evaluate(() => demo.pulso.active), false)
  await key('e')
  await wait(() => !demo.p.drive && !demo.p.change && demo.pulso.active && demo.pulso.sim.slot === 2)
  await shot('bajada')
  assert.deepEqual(errors, [])
  console.log('OK rueda, Tab, peatones, conductor y selección anticipada')
} finally {
  await browser.close()
  await vite?.close()
}
