import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
const tag = process.argv[2] || 'fps'
const errors = []
let vite
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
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

  for (const [hour, rain, slot] of [
    [14, 0, 0],
    [19.65, 1, 2],
    [20.5, 1, 1],
  ]) {
    await page.evaluate(
      ([hour, rain, slot]) => {
        Object.assign(demo.state, { auto: false, hour, rain, sky: rain })
        demo.pulso.sim.select(slot)
      },
      [hour, rain, slot],
    )
    await page.waitForTimeout(4500)
    const sample = await page.evaluate(
      () =>
        new Promise((done) => {
          const points = [],
            start = performance.now()
          function next(t) {
            points.push(t)
            if (t - start < 5000) return requestAnimationFrame(next)
            const times = points
              .slice(1)
              .map((n, i) => n - points[i])
              .sort((a, b) => a - b)
            done({
              fps: Math.round((times.length * 1000) / (t - points[0])),
              p95: Math.round(times[Math.floor(times.length * 0.95)]),
              scale: demo.state.scale,
            })
          }
          requestAnimationFrame(next)
        }),
    )
    console.log({ hour, rain, slot, ...sample })
    await page.screenshot({ path: 'qa/ritmo-' + tag + '-' + slot + '.jpg', quality: 92 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await vite?.close()
}
