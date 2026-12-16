import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 96000 })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 20000 })

  let snap = async (name, t = 150) => {
    await page.waitForTimeout(t)
    await page.screenshot({ path: 'qa/rev-' + name + '.jpg', quality: 92 })
  }
  let key = (k) => page.keyboard.press(k)
  let log = async () =>
    console.log(
      await page.evaluate(() => {
        const { vehicles, p, state, renderer } = demo
        return [
          p.drive,
          p.change?.t,
          p.id,
          p.x,
          p.z,
          state.fps,
          state.scale,
          renderer.info.render.calls,
          renderer.info.render.triangles,
          document.querySelector('#interact').textContent,
        ]
      }),
    )

  const results = await page.evaluate(() => {
    return [27, 28, 29].map((id) => {
      const { g, trim, glass, door, panes } = demo.body(id, 0xffffff)
      const wheel = demo.rim(true),
        spec = demo.profile(id)
      let w = 0,
        height = 0,
        front = 0,
        rear = 0,
        mirrors = 0,
        minY = 1
      const meshes = [g, trim, glass, ...door, ...panes]
      for (let mesh of meshes) {
        const position = mesh.geo().attributes.position.array
        for (let i = 0; i < position.length; i += 3) {
          const [x, y, z] = position.subarray(i, i + 3)
          if (i >= mesh.mirrorStart && i < mesh.mirrorEnd) mirrors = Math.max(mirrors, Math.abs(x))
          else w = Math.max(w, Math.abs(x))
          height = Math.max(height, y)
          front = Math.max(front, z)
          rear = Math.min(rear, z)
        }
      }
      for (let i = 0; i < wheel.v.length; i += 3) {
        w = Math.max(w, demo.stance(id) + wheel.v[i])
        minY = Math.min(minY, spec.tyre + (wheel.v[i + 1] * spec.tyre) / 0.319)
      }
      const ax = demo.axle({ id }, true) - demo.axle({ id }, false)
      return {
        id,
        name: spec.name,
        mm: [front - rear, 2 * w, height - minY, ax, mirrors * 2].map((m) => Math.round(m * 1000)),
        traffic: demo.vehicles.filter((o) => o.id === id && !o.parked).length,
        parked: demo.vehicles.filter((o) => o.id === id && o.parked).map((o) => [o.x, o.z]),
      }
    })
  })
  console.log(results)
  fs.writeFileSync('qa/v4-medidas.json', JSON.stringify(results, null, 2))
  const expected = [
    [3777, 1695, 1510, 2460],
    [4630, 1780, 1435, 2700],
    [4268, 1805, 1698, 2570],
  ]
  for (const [i, r] of results.entries()) {
    if (!r.traffic || !r.parked.length || expected[i].some((m, j) => m !== r.mm[j]))
      throw new Error(JSON.stringify(r))
  }
  if (!process.argv.includes('--solo-medidas')) {
    for (const {
      id,
      parked: [[x, z]],
    } of results) {
      await page.evaluate(([x, z]) => demo.pose(x - 1.83, 1.71, z, x, 0.91, z, 15, 1), [x, z])
      await snap('puerta' + id, 320)
      await key('e')
      await page.waitForFunction((id) => demo.p.drive && demo.p.id === id && !demo.p.change, id, {
        timeout: 14500,
      })
      await snap('manejo' + id)
      await key('c')
      await snap('cabina' + id, 375)
      await snap('barrido' + id, 641)
      await page.keyboard.down('w')
      await page.waitForTimeout(680)
      await page.keyboard.up('w')
      const result = await page.evaluate(() => [
        demo.p.speed,
        demo.p.spin,
        demo.p.z,
        demo.camera.position.y,
      ])
      console.log(id, result)
      if (result[1] === 0 || result[2] === z) throw new Error('Sin movimiento')
      await page.keyboard.down('Space')
      await page.waitForFunction(() => Math.abs(demo.p.speed) < 0.15)
      await page.keyboard.up('Space')
      await key('c')
      await key('e')
      await page.waitForFunction(() => !demo.p.drive && !demo.p.change)
    }
  }

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
