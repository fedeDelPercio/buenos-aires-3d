import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const b = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await b.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 200))
  })
  await page.goto(pathToFileURL('Buenos Aires.html').href + '?qa')
  await page.waitForFunction(() => !!window.demo)
  await page.keyboard.press('t')
  await page.locator('#live').click()
  await page.waitForFunction(() => demo.state.live || demo.state.status.startsWith('Sin datos'), null, {
    timeout: 10000,
  })
  console.log(await page.evaluate(() => demo.state))
  await page.locator('[data-hour="18.9"]').click()
  await page.context().setOffline(true)
  await page.locator('#live').click()
  await page.waitForFunction(() => demo.state.status.startsWith('Sin datos'))
  console.log(await page.evaluate(() => demo.state))
} finally {
  await b.close()
}
