import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.goto(pathToFileURL(resolve('Buenos Aires.html')).href + '?qa')
  await page.waitForFunction(() => !!window.demo && !document.querySelector('#loading'))
  await page.addStyleTag({ content: 'body > :not(#view) { visibility:hidden!important }' })
  const views = [
    [9, 1.7, -82, 0, 29, 0, 18.87, 0],
    [9, 1.7, -91, -6, 27, 0, 19.08, 0],
    [-49, 1.7, -74, 5, 26, 0, 18.99, 0],
    [9, 1.7, -81, -2, 28, 0, 19.35, 0],
  ]
  for (let i = 0; i < views.length; i++) {
    await page.evaluate((view) => demo.pose(...view), views[i])
    await page.waitForTimeout(540)
    await page.screenshot({ path: 'qa/portada-' + i + '.jpg', quality: 94 })
  }
} finally {
  await browser.close()
}
