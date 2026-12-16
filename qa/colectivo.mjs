import { traslado } from './traslado.mjs'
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
  await page.goto(url, { waitUntil: 'domcontentloaded' })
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

  const counts = await page.evaluate(() =>
    demo.vehicles
      .filter((o) => o.bus)
      .map((o) => {
        const unique = new Set(o.people.map((v) => v.id)).size
        if (unique !== Math.min(o.people.length, 15))
          throw Error('Se repite un pasajero antes de agotar modelos')
        if (o.people.some((v, i) => o.people.some((w, j) => i !== j && v.x === w.x && v.z === w.z)))
          throw Error('Asiento duplicado')
        return o.people.length
      }),
  )
  if (counts.length !== 24 || new Set(counts).size !== 16) throw Error('Ocupación sin variación')
  console.log('Ocupación', counts)
  await traslado(page, 8)
  const check = async (condition) => page.waitForFunction(condition, null, { timeout: 12000 })
  const status = async () =>
    console.log(
      await page.evaluate(() => {
        const { p, vehicles, state } = demo,
          q = p.transit
        return {
          transit: q?.z,
          driver: p.bus,
          speed: p.car?.speed ?? q?.o.speed,
          x: p.x,
          z: p.z,
          stopped: q?.stop,
          t: state.time,
          prompt: document.querySelector('#interact').textContent,
          sound: demo.soundState(),
        }
      }),
    )
  const hold = async (k, t) => {
    await page.keyboard.down(k)
    await page.waitForTimeout(t)
    await page.keyboard.up(k)
  }
  const shot = async (n, t) => {
    await snap('100-' + n, t)
    await status()
  }
  await shot('entrada', 720)
  await key('e')
  await check(() => demo.p.transit?.z === 4.07)
  await shot('salon', 600)
  await hold('w', 2490)
  await shot('mitad')
  await page.keyboard.down('w')
  await check(() => demo.p.transit?.z < -4.72 && demo.p.transit.o.speed > 1)
  await page.keyboard.up('w')
  await shot('fondo')
  await page.evaluate(() => (demo.p.a += Math.PI))
  await shot('vuelta')
  await key('b')
  await check(() => demo.p.transit?.stop != null && demo.p.transit.o.speed === 0)
  await shot('timbre', 620)
  await key('e')
  await check(() => !demo.p.transit)
  await shot('salida')
  await traslado(page, 8)
  await page.waitForTimeout(300)
  await key('e')
  await page.waitForTimeout(300)
  await key('e')
  await check(() => demo.p.bus)
  await shot('cabina', 470)
  await hold('w', 2600)
  await check(() => demo.p.speed > 1)
  await key('c')
  await shot('externa')
  await hold('Space', 1000)
  await key('e')
  await check(() => !!demo.p.transit)
  await shot('pie')
  await key('m')
  await shot('mapa')
  await traslado(page, 1)
  await status()
  await key('r')
  await page.waitForTimeout(2100)
  await status()
  await key('r')
  await page.waitForTimeout(3200)
  await status()
  await check(() => demo.soundState().rainGain === 0 && !demo.soundState().rainPlaying)
  await log()

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
