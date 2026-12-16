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
    if (m.type() === 'error') console.log(m.text().slice(-400))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.goto(url, { timeout: 92000, waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.demo, null, { timeout: 54000 })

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

  const tag = process.argv[2] || 'final'
  const shot = async (n, d = 60) => {
    await snap('v8' + tag + '-' + n, d)
    console.log(
      n,
      await page.evaluate(() => [
        demo.hands.status.mode,
        demo.hands.status.t?.toFixed(2),
        demo.hands.status.held,
        document.querySelector('#consume').hidden,
      ]),
    )
  }
  const checkMode = async (value) => {
    const status = await page.evaluate(() => demo.hands.status)
    if (status.mode !== value || !status.positions.flat().every(Number.isFinite))
      throw Error('Se esperaba ' + value + ' ' + JSON.stringify(status))
    return status.positions
  }
  const wheelTurn = async (keyName, name) => {
    const before = await checkMode('wheel')
    await page.keyboard.down(keyName)
    await shot(name, 420)
    const after = await checkMode('wheel')
    await page.keyboard.up(keyName)
    for (const side of [0, 1]) {
      if (Math.abs(before[side][1] - after[side][1]) < 0.04)
        throw Error('La mano no acompañó el giro de ' + name)
    }
  }
  const handoff = async (id) => {
    for (const [suffix, q] of [
      ['pago', 0.224],
      ['pasa', 0.645],
      ['pedido', 1.27],
      ['agarra', 1.611],
    ]) {
      await page.evaluate(
        (q) =>
          new Promise((resolve, reject) => {
            const check = () => {
              if (demo.hands.status.order === null) return reject(new Error('Falta el pedido'))
              if (demo.hands.status.order >= q) {
                demo.state.mode = 'shot'
                return resolve()
              }
              requestAnimationFrame(check)
            }
            check()
          }),
        q,
      )
      await shot(id + '-' + suffix, 44)
      await page.evaluate(() => (demo.state.mode = ''))
    }
  }
  const visit = async (id) => {
    await key('j')
    await page.locator('[data-scene="' + id + '"]').click({ timeout: 5000 })
    await page.waitForTimeout(500)
  }
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 20000 })
  const taste = async (id) => {
    await wait(() => demo.hands.ready())
    if (
      (await page.locator('#consume span').textContent()) !==
      (id === 'pizza' ? 'Comer la porción' : 'Tomar el cortado')
    )
      throw Error('Incorrecto el botón para ' + id)
    await shot(id, 255)
    await page.mouse.click(780, 320)
    await shot(id + '-uso', 392)
    await wait(() => !demo.hands.status.held)
    await key('Escape')
    await shot(id + '-fin', 130)
  }
  await shot('plaza', 710)
  await key('3')
  await page.waitForTimeout(610)
  await key('e')
  await page.waitForTimeout(534)
  await shot('salon')
  if (!(await page.evaluate(() => demo.p.indoors))) throw Error('No entró a Güerrín')
  await page.waitForTimeout(210)
  await key('e')
  await handoff('pizza')
  await taste('pizza')
  await visit('cafe')
  await key('f')
  await handoff('cafe')
  await taste('cafe')
  if (await page.locator('[data-scene="turista"]').count()) {
    await visit('turista')
    await key('f')
    await shot('senala', 706)
    await checkMode('turista')
    await shot('senala2', 282)
  }
  await visit('ayuda')
  await key('f')
  await shot('empuja', 1299)
  await checkMode('ayuda')
  await shot('empuja2', 486)
  await key('5')
  await page.waitForTimeout(350)
  await key('e')
  await wait(() => demo.p.drive && !demo.p.change)
  await key('c')
  await shot('auto', 521)
  await wheelTurn('a', 'dobla')
  await key('c')
  await shot('exterior')
  await checkMode('hidden')
  await key('8')
  await page.waitForTimeout(258)
  await key('e')
  await key('e')
  await wait(() => demo.p.bus)
  await shot('bondi', 461)
  await wheelTurn('d', 'busdobla')
  await page.evaluate(() => (demo.p.pitch = -0.21))
  await shot('busabajo', 241)
  await key('1')
  await page.setViewportSize({ width: 390, height: 844 })
  const mobile = await page.context().newCDPSession(page)
  await mobile.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await visit('cafe')
  await key('f')
  await wait(() => demo.hands.ready())
  await shot('movil', 340)
  const b = await page.locator('#consume').boundingBox()
  await mobile.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
  })
  await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await wait(() => !demo.hands.status.held)
  console.log('errores', errors.length)

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
