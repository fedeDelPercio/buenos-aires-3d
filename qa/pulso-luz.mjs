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
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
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
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => !!window.demo?.metro, null, { timeout: 210000 })
  console.log('Escena lista')

  for (const [id, h, r] of [
    ['dia', 14, 0],
    ['noche', 22, 0],
    ['lluvia', 20, 1],
    ['tarde', 18.5, 0],
    ['esquina', 19.7, 1],
    ['esquinaDia', 15, 0],
  ]) {
    await page.evaluate(
      ([h, r, id]) => {
        id.startsWith('esquina')
          ? demo.pose(83, 1.71, 12, -10, 6, -8, h, r)
          : demo.pose(9, 1.71, -81, 1, 16, 0, h, r)
        demo.state.scale = 1
        demo.state.quality = '1'
      },
      [h, r, id],
    )
    await page.waitForTimeout(1250)
    await page.screenshot({ path: 'qa/luz-' + tag + '-' + id + '.jpg', quality: 94 })
    console.log(id)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await vite?.close()
}
