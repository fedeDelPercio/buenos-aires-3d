import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
let browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  let page = await browser.newPage({ viewport: { width: 1350, height: 760 } })
  page.on('pageerror', (e) => console.log('error', e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 400))
  })
  await page.goto(pathToFileURL('Buenos Aires.html').href + '?qa')
  await page.waitForFunction(() => window.demo?.state.running)
  await page.keyboard.press('5')
  await page.keyboard.press('e')
  await page.waitForFunction(() => demo.p.drive)
  await page.keyboard.press('c')
  await page.waitForTimeout(700)
  await page.screenshot({ path: 'qa/qa-rearview.jpg' })
  await page.keyboard.press('1')
  let r = await page.evaluate(() => {
    let { vehicles, p, state, routes, moveTraffic } = demo,
      overlaps = 0,
      details = [],
      minimum = 50,
      pass = 0,
      passNS = 0
    for (let i = 0; i < 2400; i++) {
      let list = vehicles.filter((o) => Math.abs(o.x) < 85 && Math.abs(o.z) < 40)
      for (let v of list) {
        v.bx = v.x
        v.bz = v.z
      }
      moveTraffic(0.05, 4 + i * 0.05, p)
      for (let v of list) {
        if (v.bx < 55 && v.x >= 55 && v.east) pass++
        if (!v.east && v.bz * v.z < 0) passNS++
      }
      if (i % 10) continue
      for (let j = 0; j < list.length; j++)
        for (let k = j + 1; k < list.length; k++) {
          let a = list[j],
            b = list[k],
            d = Math.hypot(a.x - b.x, a.z - b.z)
          minimum = Math.min(minimum, d)
          if (demo.overlap(a, b) > 0.01) {
            overlaps++
            if (details.length < 4) details.push([i * 0.05, a.x, a.z, b.x, b.z])
          }
        }
    }
    return { overlaps, details, minimum, pass, passNS, vehicles: vehicles.length, routes: routes.length }
  })
  console.log(r)
  if (r.overlaps || !r.pass || !r.passNS) process.exitCode = 1
  fs.writeFileSync('qa/transito.json', JSON.stringify(r, null, 2))
} finally {
  await browser.close()
}
