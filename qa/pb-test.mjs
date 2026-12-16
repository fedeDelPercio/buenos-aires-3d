import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({ server: { port: 5182, strictPort: true, host: '127.0.0.1', hmr: false } })
await server.listen()
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text().slice(0, 320))
  })
  await page.goto('http://127.0.0.1:5182/?qa', { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 60000 })
  const views = {
    patio: [-113, 1.7, 37.4, -104.4, 2.3, 45, 11],
    cerca: [-110, 1.7, 43, -104, 1.95, 42, 16.6],
    cierre: [-117, 1.7, 27.5, -127, 1.65, 36, 17.4],
    guerrin: [-402, 1.71, 5, -402, 3.7, 12, 18.55],
    mcd: [66, 1.71, 9, 77, 4, 17, 17.5],
  }
  for (const [name, args] of Object.entries(views)) {
    await page.evaluate((args) => demo.pose(...args), args)
    await page.waitForTimeout(360)
    await page.screenshot({ path: 'qa/pb-' + (process.argv[2] || 'fin') + '-' + name + '.jpg', quality: 91 })
    console.log(name, await page.evaluate(() => demo.renderer.info.render))
  }
  const walls = await page.evaluate(async () => {
    const { collide } = await import('/src/city.js')
    return [-1, 1].map((sign) => {
      let x = -114, z = 49
      for (let i = 0; i < 200; i++) [x, z] = collide(x + sign * 0.12, z, 0.31)
      return x
    })
  })
  console.log('Colisiones en el patio', walls)
  if (walls[0] < -127.3 || walls[0] > -126 || walls[1] > -105.6 || walls[1] < -106.2)
    throw Error('Falla de colisión en el patio de Corrientes')
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser?.close()
  await server.close()
}
