import { check } from './lanus-browser.mjs'
import assert from 'node:assert/strict'
await check(async ({ open, until, shot, state, mark, errors }) => {
  const a = await open()
  mark('Medir recorrido en modo automático')
  const sample = async (label) => {
    const timing = await a.evaluate(async () => {
      const delay = [],
        draws = []
      await new Promise((resolve) => {
        let last = 0
        function frame(t) {
          if (last) delay.push(t - last)
          last = t
          draws.push(demo.renderer.info.render.calls)
          if (delay.length < 140) requestAnimationFrame(frame)
          else resolve()
        }
        requestAnimationFrame(frame)
      })
      const fps = (1000 * delay.length) / delay.reduce((a, b) => a + b, 0)
      delay.sort((a, b) => a - b)
      return {
        fps: Math.round(fps),
        p95: Math.round(delay[Math.floor(delay.length * 0.95)]),
        stalls: delay.filter((d) => d > 100).length,
        longest: Math.round(delay.at(-1)),
        scale: demo.state.scale,
        draws: Math.max(...draws),
      }
    })
    console.log(label, timing)
  }
  await a.evaluate(() => {
    demo.state.quality = 'auto'
    window.dispatchEvent(new Event('resize'))
  })
  await sample('Capital')
  await a.keyboard.press('m')
  await a.click('#z-travel')
  await until(a, () => demo.p.z > 3100)
  await sample('Lanús')
  await a.evaluate(() => Object.assign(demo.state, { hour: 22, sky: 1, rain: 1, auto: false }))
  await sample('Lanús con lluvia')
  await shot(a, 'sur-lluvia')
  await sample('Lluvia sostenida')
  mark('Incendio por impactos en modo paseo')
  await a.evaluate(() => {
    const v = (window.auto = demo.vehicles.find((v) => v.parked && !v.bus && v.z > 3500 && v.x < -90))
    demo.pose(v.x + 6.3, 1.715, v.z, v.x, 0.76, v.z, 17)
  })
  await a.keyboard.press('1')
  await until(a, () => demo.pulso.active)
  await a.evaluate(() => demo.pulso.press(0, true))
  await until(a, () => demo.salud(auto) < 45 || demo.pulso.sim.left === 0)
  console.log('HP', await a.evaluate(() => demo.salud(auto)))
  await until(a, () => demo.salud(auto) === 0)
  await a.evaluate(() => {
    demo.pulso.press(0, false)
    window.t0 = demo.state.time
  })
  await shot(a, 'llamas')
  await until(a, () => demo.state.time - window.t0 > 1.82)
  await shot(a, 'explosion')
  await until(a, () => demo.state.time - window.t0 > 5)
  await shot(a, 'quemado')
  await a.keyboard.press('q')
  mark('Usar auto y techo del colectivo como refugio')
  await a.keyboard.press('z')
  await a.click('[data-zmap="lanus"]')
  await a.click('[data-level="4"]')
  await a.click('#z-start')
  await until(a, () => demo.pulso.z.status.mission)
  await a.evaluate(() => {
    const { p, vehicles } = demo
    const v = (window.bus = vehicles.find((o) => o.parked && o.bus && o.z > 3500))
    const car = (window.baseCar = vehicles.find((o) => o.parked && !o.bus && o.x === -82 && o.z === v.z))
    Object.assign(p, { x: car.x - 1.94, z: v.z + 0.01, a: Math.PI / 2, pitch: -0.19 })
  })
  await a.keyboard.down('w')
  await a.keyboard.press('Space')
  await until(a, () => demo.p.x > baseCar.x + 0.13)
  await a.keyboard.up('w')
  await until(a, () => demo.p.roof === baseCar)
  await until(a, () => demo.pulso.z.status.carHP === 100)
  await a.keyboard.down('w')
  await a.keyboard.press('Space')
  await until(a, () => demo.p.x > bus.x - 0.72)
  await a.keyboard.up('w')
  await until(a, () => demo.p.roof === bus)
  await shot(a, 'techo')
  await until(a, () => demo.pulso.z.status.carHP < 100 && demo.pulso.z.status.carHP > 0)
  assert.equal(await a.evaluate(() => demo.pulso.z.status.bites), 0)
  assert(await a.isVisible('#p-ui'))
  assert.match(await a.innerText('#z-crushed'), /colectivo/)
  await shot(a, 'techo-asedio')
  await until(a, () => demo.salud(bus) === 0)
  await until(a, () => !demo.p.roof && !demo.p.jump)
  await shot(a, 'caida')
  console.log('Techo, protección, destrucción y caída OK')
  assert.deepEqual(errors, [])
})
