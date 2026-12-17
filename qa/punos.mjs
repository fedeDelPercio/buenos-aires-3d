import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'

// Drive the actual first-person renderer with a repeatable clock and lighting.
const dir = 'backups/manos'
const label = process.argv[2] || 'prueba'
await mkdir(dir, { recursive: true })
const vite = await createServer({
  server: { host: '127.0.0.1', port: 5297, strictPort: true, hmr: false, watch: null },
  plugins: [
    {
      name: 'visor-manos',
      configureServer(server) {
        server.middlewares.use('/visor', (_, response) => {
          response.setHeader('Content-Type', 'text/html')
          response.end('<canvas id="view"></canvas>')
        })
      },
    },
  ],
})
let browser
try {
  await vite.listen()
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--enable-webgl', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(vite.resolvedUrls.local[0] + 'visor')
  await page.evaluate(async () => {
    const { camera, renderer, u, T } = await import('/src/engine.js')
    const { arms } = await import('/src/manos.js')
    const hands = arms(new T.Scene())
    for (const hand of hands) {
      const change = (pose) => hand.put(pose, new T.Vector3(), new T.Quaternion(), new T.Vector3(0, -0.38, 0))
      for (const pose of ['wheel', 'pizza', 'cafe', 'pay', 'point', 'push']) {
        change(pose)
        const palm = hand.palm.geometry,
          arm = hand.arm.geometry
        change('fist')
        if (palm === hand.palm.geometry || arm === hand.arm.geometry) throw Error('Puño sin geometría propia')
        if (!hand.palm.geometry.attributes.normal.array.every(Number.isFinite)) throw Error('Normal inválida')
        change(pose)
        if (palm !== hand.palm.geometry || arm !== hand.arm.geometry)
          throw Error('Pose no restaurada ' + pose)
      }
    }
    const { gestosArcade } = await import('/src/gestosArcade.js')
    const gestures = gestosArcade()
    u.sun.value.set(-0.4, 0.85, 0.6).normalize()
    window.paint = (phase, side, width) => {
      camera.aspect = width / 720
      renderer.setSize(width, 720)
      renderer.setClearColor(0x68777d)
      renderer.clear()
      renderer.info.reset()
      gestures.draw({ kind: 'punch', phase, side })
      return [renderer.domElement.toDataURL('image/png').split(',')[1], renderer.info.render]
    }
  })
  const frames = [
    ['guardia', 0, 1],
    ['preparacion', 0.16, 1],
    ['medio', 0.25, 1],
    ['derecha', 0.38, 1],
    ['izquierda', 0.38, -1],
    ['retorno', 0.7, -1],
    ['fin', 1, -1],
    ['vertical', 0, 1, 405],
  ]
  const images = []
  for (const [name, phase, side, width = 1280] of frames) {
    const [data, stats] = await page.evaluate((args) => paint(...args), [phase, side, width])
    assert(stats.calls >= 2 && stats.calls <= 4)
    const input = Buffer.from(data, 'base64')
    images.push(input)
    await writeFile(dir + '/' + label + '-' + name + '.png', input)
    if (!phase) console.log(name, stats)
  }
  assert.deepEqual(images[0], images[6], 'El puño debe volver exactamente a la guardia')
  assert(!images[3].equals(images[4]))
  const sheet = await Promise.all(
    images.slice(0, 6).map(async (img, i) => ({
      input: await sharp(img)
        .resize(640)
        .extract({ left: 0, top: 140, width: 640, height: 220 })
        .png()
        .toBuffer(),
      top: 220 * Math.floor(i / 2),
      left: (i % 2) * 640,
    })),
  )
  await sharp({ create: { width: 1280, height: 660, channels: 3, background: 'black' } })
    .composite(sheet)
    .png()
    .toFile(dir + '/' + label + '.png')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await vite.close()
}
