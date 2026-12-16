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
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  let url = pathToFileURL(resolve('Buenos Aires.html')).href + '?qa'
  await page.context().setOffline(true)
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

  const assert = (v, reason) => {
    if (!v) throw Error(reason)
  }
  const report = { errors, clips: [], views: [] }
  const wait = (fn) => page.waitForFunction(fn, null, { timeout: 10000 })
  const sleep = (t) => page.waitForTimeout(t)
  await page.evaluate(() => {
    window.played = []
    const start = AudioBufferSourceNode.prototype.start
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start = function (...a) {
      if (this.context instanceof AudioContext && !this.loop && this.buffer?.duration > 1) {
        const info = { seconds: this.buffer.duration, started: this.context.currentTime }
        this.record = info
        played.push(info)
        this.addEventListener('ended', () => (info.ended = this.context.currentTime))
      }
      return start.apply(this, a)
    }
    AudioBufferSourceNode.prototype.stop = function (...a) {
      if (this.record) this.record.stopped = this.context.currentTime
      return stop.apply(this, a)
    }
  })
  for (const [n, spot] of [
    ['julio', '3'],
    ['parada', '7'],
  ]) {
    const file = n + '.mp3'
    const real = fs.readFileSync('public/' + file).toString('base64')
    const clip = await page.evaluate(
      async ({ file, real }) => {
        const files = Object.keys(window.cityFiles).filter((n) => n.endsWith('.mp3'))
        const contents = window.cityFiles[file]
        const ctx = new OfflineAudioContext(1, 44100 * 105, 44100)
        const clip = await ctx.decodeAudioData(await (await fetch(contents)).arrayBuffer())
        const node = ctx.createBufferSource()
        node.buffer = clip
        node.connect(ctx.destination)
        node.start()
        const b = await ctx.startRendering(),
          samples = b.getChannelData(0),
          energy = []
        for (let t = 0; t < clip.duration - 1; t += 3) {
          let e = 0
          for (let k = t * 44100; k < Math.min((t + 3) * 44100, clip.length); k += 4) e += samples[k] ** 2
          energy.push(Math.sqrt(e / 33075))
        }
        return {
          files,
          file,
          match: contents.split(',')[1] === real,
          duration: clip.duration,
          lowestRMS: Math.min(...energy),
        }
      },
      { file, real },
    )
    assert(
      clip.files.length === 3 && clip.files.includes('calle.mp3') &&
        clip.match &&
        clip.duration > (n === 'julio' ? 99 : 68) &&
        clip.lowestRMS > 0.002,
      'Empaquetado o duración incorrectos',
    )
    await key(spot)
    if(spot==='3') await page.evaluate(()=>{demo.p.a=Math.atan2(-10.05,4.5)})
    await page.keyboard.down('w')
    await page.waitForFunction((n) => demo.walkers.some((o) => o.voice === n && o.spoken === 1), n, {
      timeout: 6500,
    })
    await page.keyboard.up('w')
    await sleep(160)
    const spect = await page.evaluate(async (n) => {
      const o = demo.walkers.find((o) => o.voice === n)
      const start = performance.now()
      let peak = 0,
        question = 0,
        frames = 0
      while (performance.now() - start < 4000) {
        const t = (performance.now() - start) / 1000
        if (t < 0.55) question = Math.max(question, o.talk || 0)
        peak = Math.max(peak, o.talk || 0)
        frames++
        await new Promise(requestAnimationFrame)
      }
      return { frames, peak, question, spoken: o.spoken }
    }, n)
    assert(spect.spoken === 1 && spect.peak > 0.08, 'No reaccionó ' + n)
    console.log(clip, spect)
    await key('1')
    await sleep(360)
    report.clips.push({ ...clip, ...spect })
  }
  report.played = await page.evaluate(() => played)
  console.log(report.played)
  assert(
    report.played.length === 2 && report.played.every((x) => x.ended > 0 && x.stopped > 0),
    'Cortes de audio',
  )
  await key('8')
  await key('e')
  await key('e')
  await wait(() => demo.p.bus)
  await sleep(700)
  await page.mouse.move(40, 340)
  await page.mouse.down()
  for (const [name, x] of [
    ['lado', 656],
    ['diagonal', 947],
    ['atras', 1284],
  ]) {
    await page.mouse.move(x, 340, { steps: 12 })
    await snap('v6-mouse-' + name, 310)
    const data = await page.evaluate(() => ({
      angle: demo.p.look,
      driver: demo.p.bus,
      at: [...demo.camera.position.toArray()],
    }))
    assert(
      data.driver && Math.abs(data.angle + Math.min(Math.PI, (x - 40) * 0.00255)) < 0.075,
      'Giro del chofer ' + name,
    )
    report.views.push({ name, ...data })
  }
  await sleep(1950)
  assert(
    await page.evaluate(() => Math.abs(demo.p.look) > 3),
    'La vista vuelve sola con el colectivo quieto',
  )
  await page.mouse.up()
  await page.keyboard.down('w')
  await wait(() => demo.p.speed > 1.3 && Math.abs(demo.p.look) < 0.1)
  await page.keyboard.up('w')
  await page.keyboard.down('Space')
  await wait(() => demo.p.speed === 0)
  await page.keyboard.up('Space')
  await key('c')
  await snap('v6-mouse-exterior')
  await key('c')
  await key('e')
  await wait(() => !!demo.p.transit)
  await page.keyboard.down('w')
  await wait(() => demo.p.transit.z < -0.53)
  await page.keyboard.up('w')
  await key('e')
  await wait(() => !demo.p.transit && !demo.p.drive)
  await log()
  fs.writeFileSync('qa/v6-recorrido.json', JSON.stringify(report, null, 2))

  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
