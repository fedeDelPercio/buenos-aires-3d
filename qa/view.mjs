import { chromium } from 'playwright'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
try {
  let page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => console.log(e))
  page.on('console', (e) => console.log(e.text().slice(-1800)))
  await page.goto('http://127.0.0.1:5193/?qa')
  await page.waitForFunction(() => window.demo?.pose !== undefined, null, { timeout: 30000 })
  console.log(
    await page.evaluate(() => {
      let gl = document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  for (let [s, args] of Object.entries({
    inicio: [9, 1.72, -81, 1, 28, 0, 18.6],
    mcd: [57, 1.8, 1, 76, 4, 16, 17],
    taxi: [-48, 1.9, 88, -9, 20, 0, 18.6],
    plaza: [-29, 1.7, 73, 0, 25, 0, 16],
    corrientes: [-318, 2, 1, -403, 4, 10, 17],
    pizza: [-402, 1.7, 1, -402, 2.5, 12, 18.8],
    salon: [-402, 1.7, 13, -400, 1.7, 18, 22],
    noche: [-90, 1.7, 0, 0, 12, 0, 22, 1],
    arriba: [0, 61.72, 0, 0, 40, -55, 15],
  })) {
    console.log(s, await page.evaluate((args) => window.demo.pose(...args), args))
    await page.waitForTimeout(230)
    await page.screenshot({ path: 'qa/' + s + '.jpg', quality: 91 })
  }
} finally {
  await browser.close()
}
