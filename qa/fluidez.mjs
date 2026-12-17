// Local-only frame pacing replay. Compare runs on the same computer and GPU.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const tag = (process.argv[2] || 'prueba').replace(/[^a-z0-9_-]/gi, '')
const out = 'backups/fluidez'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
// Optional reference uses the same dependencies and room code as the candidate.
// Only the renderer files are read from the chosen commit. No checkout required.
const ref = process.argv[3]
if (ref) assert.match(ref, /^[a-f0-9]{7,40}$/)
const comparison = {
  name: 'renderer-baseline',
  enforce: 'pre',
  load(id) {
    const match = id.match(/\/(src\/(game|engine|city|traffic|infectados|brote)\.js)$/)
    if (match) return execFileSync('git', ['show', ref + ':' + match[1]], { encoding: 'utf8' })
  },
}
const vite = await createServer({
  plugins: ref ? [comparison] : [],
  server: { host: '127.0.0.1', port: 5294, hmr: false, watch: null },
  logLevel: 'error',
})
try {
  await vite.listen()
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 140))
  })
  await page.addInitScript(() => {
    let seed = 123456
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  })
  await page.goto(vite.resolvedUrls.local[0] + '?qa', { waitUntil: 'commit', timeout: 75000 })
  await page.waitForFunction(() => window.demo && !document.querySelector('#loading'), null, {
    timeout: 160000,
  })
  const report = await page.evaluate(() => {
    const gl = demo.renderer.getContext()
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const stats = (window.stepStats = { calls: 0, triangles: 0, passes: 0, cpu: 0 })
    const render = demo.renderer.render.bind(demo.renderer)
    demo.renderer.render = (...params) => {
      const t = performance.now()
      render(...params)
      stats.cpu += performance.now() - t
      stats.calls += demo.renderer.info.render.calls
      stats.triangles += demo.renderer.info.render.triangles
      stats.passes++
    }
    return {
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      size: [innerWidth, innerHeight],
      startup: Math.round(performance.now()),
      children: demo.scene.children.length,
      results: [],
    }
  })
  console.log(JSON.stringify(report))
  const sample = async (name) => {
    await page.waitForTimeout(name === 'horda' ? 350 : 2200)
    const metrics = await page.evaluate(
      (duration) =>
        new Promise((done) => {
          const times = []
          let last, first
          const f = (x) => +x.toFixed(2)
          const stats = window.stepStats
          function tick(t) {
            if (last) {
              times.push(t - last)
            } else {
              first = t
              for (const k of Object.keys(stats)) stats[k] = 0
            }
            last = t
            if (t - first < duration) return requestAnimationFrame(tick)
            times.sort((a, b) => a - b)
            const n = times.length
            done({
              fps: f((1000 * n) / (t - first)),
              p50: f(times[n >> 1]),
              p95: f(times[Math.floor(n * 0.95)]),
              p99: f(times[Math.floor(n * 0.99)]),
              max: f(times[n - 1]),
              samples: n,
              over50: times.filter((v) => v > 50.5).length,
              draws: Math.round(stats.calls / n),
              triangles: Math.round(stats.triangles / n),
              passes: f(stats.passes / n),
              renderCpuMs: f(stats.cpu / n),
              scale: f(demo.state.scale),
              scene: demo.pulso.z.active ? demo.pulso.z.status.stage : demo.p.drive ? 'car' : 'city',
            })
          }
          requestAnimationFrame(tick)
        }),
      name === 'horda' ? 3400 : 5000,
    )
    report.results.push({ name, ...metrics })
    console.log(name, JSON.stringify(metrics))
    await page.screenshot({ path: out + '/' + tag + '-' + name + '.jpg', quality: 88 })
    writeFileSync(out + '/' + tag + '.json', JSON.stringify({ ...report, errors }, null, 2))
  }
  await page.evaluate(() => demo.pose(9, 1.715, -81, 0, 24, 0, 18.57))
  await sample('plaza')
  await page.evaluate(() => demo.pose(-86, 1.72, 5.9, 0, 13.2, 0, 22, 1))
  await sample('lluvia')
  await page.evaluate(() => demo.go(4))
  await page.keyboard.press('e')
  await page.waitForFunction(() => demo.p.drive, null, { timeout: 30000 })
  await page.keyboard.press('c')
  await sample('volante')
  await page.evaluate(() => {
    demo.go(0)
    Object.assign(demo.state, { sky: 0, rain: 0 })
    demo.pulso.z.open()
  })
  await page.click('[data-level="5"]')
  await page.click('#z-start')
  await page.waitForFunction(() => demo.pulso.z.status.stage === 'fight', null, { timeout: 55000 })
  await sample('horda')
  assert.equal(report.results.at(-1).scene, 'fight')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await vite.close()
}
