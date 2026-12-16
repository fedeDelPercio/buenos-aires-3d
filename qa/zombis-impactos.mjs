import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-150))
})
const wait = (fn) => page.waitForFunction(fn, null, { timeout: 80000 })
try {
  const url = process.env.BA_SITE || pathToFileURL('Buenos Aires.html').href
  await page.goto(url + '?qa&liviano&zombis', { waitUntil: 'commit', timeout: 90000 })
  await wait(() => !!window.demo?.pulso)
  await page.click('[data-level="1"]')
  await page.click('#z-start')
  await wait(() => demo.pulso.z.list.length > 1)
  await page.evaluate(() => {
    const { p, pulso } = demo
    // Stop only the actor's feet in a clear patch. Keep damage, cooldowns,
    // input, masks, projectiles, collision queries and UI running normally.
    const q = pulso.z.list.find((o) => !o.bodyTarget && o.kind < 2)
    if (!q) throw Error('No hay un caminante libre')
    window.target = q
    window.historyHealth = []
    function align() {
      if (q.hp !== historyHealth.at(-1)) historyHealth.push(q.hp)
      if (q.dead) return
      q.x = p.x
      q.z = p.z + 3.4
      p.a = 0
      p.pitch = Math.atan2(1.04 - p.y, 3.4)
      requestAnimationFrame(align)
    }
    align()
  })
  await page.mouse.move(480, 270)
  await page.mouse.down({ button: 'right' })
  await wait(() => demo.pulso.sim.aim === 1)
  await page.mouse.down()
  await wait(() => target.dead > 0 || demo.pulso.sim.sequence >= 18)
  await page.mouse.up()
  await page.mouse.up({ button: 'right' })
  const result = await page.evaluate(() => ({
    history: historyHealth,
    kills: demo.pulso.z.status.kills,
    heads: demo.pulso.z.status.heads,
  }))
  console.log(result)
  assert.deepEqual(
    result.history,
    Array.from({ length: 13 }, (_, i) => 12 - i),
  )
  assert.equal(result.heads, 0)
  await page.keyboard.press('q')
  await wait(() => !demo.pulso.active)
  await page.keyboard.press('q')
  await page.keyboard.press('f')
  await wait(() => demo.pulso.status.stage === 'fight' && demo.pulso.swarm.remaining > 0)
  assert(await page.evaluate(() => !demo.pulso.z.active && !demo.pulso.z.list.length))
  await page.keyboard.press('q')
  assert.deepEqual(errors, [])
  console.log('OK doce impactos al cuerpo, salida y regreso a la defensa de drones')
} finally {
  await browser.close()
}
