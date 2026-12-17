// Rodaje local sobre el motor de BAGAME. Los controles de cámara y reloj
// se inyectan sólo en el servidor de Vite que se cierra al terminar el rodaje.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { dir, tomas, audioJulio, fps } from './plan.mjs'

const args = process.argv.slice(2)
const preview = args.includes('--prueba')
const selected = args.filter((s) => !s.startsWith('--'))
const shots = tomas.filter(([id]) => !selected.length || selected.includes(id))
if (!shots.length) throw Error('No hay tomas seleccionadas')
const width = preview ? 896 : 1920
mkdirSync(dir, { recursive: true })
const pcm = execFileSync('ffmpeg', [
  '-v',
  'error',
  '-ss',
  String(audioJulio),
  '-i',
  'public/julio.mp3',
  '-t',
  '7.2',
  '-ac',
  '1',
  '-ar',
  '24000',
  '-f',
  'f32le',
  '-',
])
const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4)
const rms = Array.from({ length: fps * 7 }, (_, i) => {
  const offset = i * 1000 + (i / fps >= 4.27 ? 4560 : 0)
  const a = samples.subarray(offset, offset + 1000)
  return Math.min(1, 6 * Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length))
})
function rodaje(code, id) {
  if (id.endsWith('/src/traffic.js'))
    return code.replace('if (o === inside) {', 'if (window.despejar?.(o)) continue; if (o === inside) {')
  if (!id.endsWith('/src/game.js')) return
  const patched = code
    .replaceAll('requestAnimationFrame(frame)', 'void 0')
    .replace('let dt = clamp((now - prev) / 1000, 0, 0.08)', 'let dt = 1/24')
    .replace('walk = locomotion(dt / n)', 'walk = 0')
    .replace('  cameraUpdate()\n', '  cameraUpdate()\n  window.ajuste?.(camera)\n')
    .replace('  else hands.draw(', '  else if (window.manos) hands.draw(')
    .replace(
      '  requestAnimationFrame((t) => {',
      `  window.filmar = () => frame(prev+1000/24)
  window.camaraInterior = () => {driveCam=1}
  window.demo.state.quality = '1'
  resize()
  requestAnimationFrame((t) => {`,
    )
  if (!patched.includes('window.ajuste') || !patched.includes('window.filmar'))
    throw Error('Revisar integración del motor')
  return patched
}
const server = await createServer({
  server: { host: '127.0.0.1', port: 5287, hmr: false },
  logLevel: 'error',
  plugins: [
    { name: 'rodaje', enforce: 'pre', transform: (code, id) => rodaje(code.replaceAll('\r\n', '\n'), id) },
  ],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--ignore-gpu-blocklist',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-gpu-vsync',
    ],
  })
  const page = await browser.newPage({
    viewport: { width, height: (width * 9) / 16 },
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (e) => console.error(e.message.slice(0, 200)))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 200))
  })
  await page.addInitScript(() => {
    let seed = 241218
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  })
  await page.goto(server.resolvedUrls.local[0] + '?qa', { waitUntil: 'commit', timeout: 60000 })
  await page.waitForFunction(() => window.filmar && !document.getElementById('loading'), null, {
    timeout: 150000,
  })
  console.log(
    'Motor',
    await page.evaluate(() => [
      demo.renderer.domElement.width,
      demo.renderer.domElement.height,
      demo.renderer.getContext().getParameter(37446),
    ]),
  )
  await page.evaluate(
    ({ rms, fps }) => {
      const { go, pose, p, state, camera, vehicles, metro, hands, walkers, fiesta } = demo
      const { PI, sin, cos, atan2, hypot } = Math
      const mix = (a, b, u) => a + (b - a) * u
      const smooth = (t) => t * t * (3 - 2 * t)
      const clima = (hour, rain = 0) =>
        Object.assign(state, { hour, sky: rain, rain, auto: false, live: false })
      function cam(x, y, z, X, Y, Z, fov = 50) {
        Object.assign(p, {
          x,
          y,
          z,
          a: atan2(X - x, Z - z),
          pitch: atan2(Y - y, hypot(X - x, Z - z)),
          look: 0,
        })
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      const julio = walkers.find((o) => o.voice === 'julio')
      window.preparar = (id) => {
        if (fiesta.active) fiesta.end()
        go(0)
        window.manos = false
        window.despejar = null
        if (id === 'avenida') {
          go(7)
          window.bus100 = vehicles.find((o) => o.bus && o.hold === 12)
        }
        clima(18.6)
        camera.fov = 64
        camera.updateProjectionMatrix()
        if (['movil', 'julio'].includes(id)) demo.visitEvent('julio')
        if (id === 'muzza') {
          pose(-402, 1.59, 17.4, -397.7, 1.6, 17.48)
          p.indoors = true
          window.manos = true
          hands.take('pizza')
          for (let i = 0; i < 25; i++) hands.tick(1 / fps, 0)
        }
        if (id === 'volante' || id === 'lluvia') {
          go(4)
          const cars = vehicles
            .filter((v) => v.parked && !v.bus && !v.special)
            .sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))
          const car = cars.find((v) => {
            Object.assign(p, { x: v.x + cos(v.a) * 1.6, z: v.z - sin(v.a) * 1.6 })
            return demo.board(p, v)
          })
          if (!car) throw Error('No hay auto disponible')
          demo.exchange(p, 10)
          window.camaraInterior()
          const road = (z) => 18.9 + 30 / (1 + Math.exp((z - 96) / 15))
          window.despejar = (o) =>
            o !== car &&
            (id === 'volante'
              ? o.z > 46 && o.z < 170 && Math.abs(o.x - road(o.z)) < 2.45
              : o.x > -223 && o.x < -105 && Math.abs(o.z + 5.5) < 2.5)
          window.manos = true
          clima(id === 'lluvia' ? 20.6 : 18.24, id === 'lluvia' ? 1 : 0)
        }
        if (['sube', 'anden', 'puertas', 'viaje'].includes(id)) {
          pose(-92, 1.7, 6.5, -92, 1, 8)
          metro.use()
          metro.tick(3.8)
          metro.use()
          if (id !== 'sube') {
            metro.tick(1.32)
            metro.tick(id === 'anden' ? 2.8 : 5.46)
            if (id === 'viaje') {
              metro.tick(1)
              metro.use()
              metro.tick(6)
              metro.tick(0.7)
            }
          }
          if (!metro.inside) throw Error('No se ingresó al subte')
        }
        if (['fiesta', 'campeones', 'cierre'].includes(id)) {
          clima(20.65)
          fiesta.start(id === 'fiesta' ? 0.8 : id === 'campeones' ? 2.8 : 5.8)
        }
      }
      window.tomar = (id, i, n) => {
        const u = i / (n - 1),
          t = i / fps,
          v = smooth(u)
        switch (id) {
          case 'obelisco':
            cam(32 - 29 * u, 34 - 18 * u, -120 + 18 * u, 0, 29 + 5 * u, 0, 46)
            break
          case 'avenida':
            clima(16.8)
            {
              const b = window.bus100,
                c = cos(b.a),
                s = sin(b.a)
              const side = -5.1 + 1.7 * u,
                f = 10.8 - 2.6 * u
              cam(
                b.x + side * c + f * s,
                1.05 + 0.42 * u,
                b.z - side * s + f * c,
                b.x + 3.5 * s,
                1.81,
                b.z + 3.5 * c,
                47,
              )
            }
            break
          case 'volante':
          case 'lluvia': {
            const wet = id === 'lluvia'
            const z = wet ? -5.35 + 1.36 * u : 141 - 18 * t,
              k = 1 / (1 + Math.exp((z - 96) / 15))
            const x = wet ? -190 + 18 * t : 18.9 + 30 * k
            const a = wet ? PI / 2 - 0.038 : PI - Math.atan(2 * k * (1 - k))
            Object.assign(p, {
              x,
              z,
              a,
              speed: 18,
              steer: -0.158 * cos(PI * u),
              spin: t * 57,
              look: wet ? -0.04 : 0.11 * sin(PI * u),
              pitch: 0.042,
            })
            Object.assign(p.car, { x, z, a, speed: p.speed, spin: p.spin, steer: p.steer })
            break
          }
          case 'guerrin':
            clima(18.92)
            cam(-394 - 7 * u, 2.7 - 0.96 * u, 1.7 + 4 * u, -402.5, 3.8 - 0.58 * u, 12.4, 58)
            break
          case 'muzza':
            p.pitch = -0.27
            break
          case 'movil':
          case 'julio': {
            const wide = id === 'movil'
            const j = wide ? i : 3 * fps + i,
              sec = j / fps
            const speech =
              (sec > 0.84 && sec < 2.5) ||
              (sec > 2.94 && sec < 3.31) ||
              (sec > 3.62 && sec < 4.22) ||
              sec > 4.46
            Object.assign(julio, {
              interview: true,
              asking: !speech,
              talk: speech ? rms[j] : 0,
              a: 2.09 + 0.04 * sin(4 * t),
            })
            clima(17.4)
            if (wide) cam(-414.1 + 0.95 * u, 1.58, 7.6 + 0.4 * u, -411.52, 1.43, 9.75, 37)
            else
              cam(
                -411.56 + 0.18 * u,
                1.64 + 0.014 * sin(t * 2),
                8.72 + 0.25 * u,
                -412.01,
                1.56,
                10.2,
                33 - 2 * u,
              )
            break
          }
          case 'sube':
            p.pitch = -0.155 + 0.23 * v
            break
          case 'anden':
            cam(2200 - 0.5 * u, 1.35, -2.28 - 0.41 * u, 2207 - 5.8 * v, 1.44, 1.4, 57)
            break
          case 'puertas':
            if (i === fps) {
              metro.use()
              if (metro.status.phase !== 'train') throw Error('No se abordó el tren')
            }
            cam(
              2200,
              1.57 + 0.036 * sin(4 * PI * u),
              -2.68 + 4.34 * v,
              2200 - 3 * Math.max(0, (u - 0.63) / 0.37) ** 2,
              1.42,
              3.45,
              64,
            )
            break
          case 'viaje':
            cam(2200 - 3.3 * u, 1.69 + 0.016 * sin(11 * t), 1.84, 2188, 1.08, 1.23, 59)
            break
          case 'fiesta':
            cam(5 - 3 * u, 1.71 + 0.35 * u, -41 + 11 * u, 0, 4 + 6 * u, 0, 61)
            break
          case 'campeones':
            cam(-24 + 19 * u, 9 + 11 * u, -82 - 14 * u, 0, 27, 0, 53)
            break
          case 'cierre':
            cam(-5 + 18 * u, 20 + 8 * u, -96 - 15 * u, 0, 27, 0, 53)
            break
        }
        window.filmar()
        return demo.renderer.domElement.toDataURL('image/jpeg', 0.96).split(',')[1]
      }
    },
    { rms, fps },
  )
  const sheet = []
  for (const [id, duration] of shots) {
    const then = Date.now()
    mkdirSync(dir + '/' + id, { recursive: true })
    await page.evaluate((id) => preparar(id), id)
    const count = duration * fps
    for (let i = 0; i < count; i++) {
      const key = i === 0 || i === Math.floor(count / 2) || i === count - 1
      if (preview && !key) {
        if (['sube', 'anden', 'puertas', 'viaje', 'muzza', 'campeones', 'fiesta', 'cierre'].includes(id))
          await page.evaluate(
            ([id, i]) => {
              if (id === 'puertas' && i === 24) demo.metro.use()
              demo.metro.tick(1 / 24)
              demo.hands.tick(1 / 24, 0)
              demo.fiesta.tick(1 / 24)
              demo.state.time += 1 / 24
            },
            [id, i],
          )
        continue
      }
      const jpg = Buffer.from(
        await page.evaluate(([id, i, n]) => tomar(id, i, n), [id, i, count]),
        'base64',
      )
      if (jpg.length < 12000) throw Error('Cuadro vacío ' + id)
      if (!preview) writeFileSync(dir + '/' + id + '/' + String(i).padStart(4, '0') + '.jpg', jpg)
      if (key) {
        const ix = sheet.length
        const small = await sharp(jpg).resize(384, 216).toBuffer()
        sheet.push({ input: small, left: (ix % 3) * 384, top: Math.floor(ix / 3) * 216 })
        if (i === Math.floor(count / 2)) writeFileSync(dir + '/' + id + '.jpg', jpg)
      }
    }
    console.log(
      id,
      Math.round((Date.now() - then) / 100) / 10 + 's',
      await page.evaluate(() => demo.metro.status.phase),
    )
    await sharp({
      create: { width: 1152, height: (sheet.length / 3) * 216, channels: 3, background: 'black' },
    })
      .composite(sheet)
      .jpeg({ quality: 88 })
      .toFile(dir + '/' + (preview ? 'prueba' : 'tomas') + '.jpg')
  }
} finally {
  await browser?.close()
  await server.close()
}
