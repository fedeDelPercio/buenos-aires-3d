import { check } from './lanus-browser.mjs'
import assert from 'node:assert/strict'
import { baseLanus } from '../src/lanusPlano.js'
await check(async ({ open, until, shot, state, mark, errors }) => {
  const a = await open()
  const press = (key) => a.keyboard.press(key)
  async function ready() {
    await a.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
  }
  mark('Alternar piñas')
  await press('1')
  await until(a, () => demo.pulso.active && !demo.pulso.sim.slot)
  await press('1')
  await until(a, () => demo.pulso.sim.gun.kind === 'punch')
  await press('q')
  console.log('Alternar 1 → piñas OK')
  mark('Selector de mapa')
  await press('z')
  await a.waitForSelector('#z-start')
  assert.equal(await a.getAttribute('[data-zmap=capital]', 'aria-pressed'), 'true')
  await a.click('[data-zmap=lanus]')
  await a.click('[data-level="1"]')
  await shot(a, 'elegir-lanus')
  await a.click('#z-start')
  await until(a, () => demo.p.z > 3100 && demo.pulso.z.status.incoming.length > 0)
  await shot(a, 'oleada-lanus')
  await until(a, () => demo.pulso.z.list.some((o) => o.z > 3100))
  console.log('Horda en zona sur', await state(a))
  await press('q')
  await until(a, () => !demo.pulso.z.active)
  await press('z')
  assert.equal(await a.getAttribute('[data-zmap=capital]', 'aria-pressed'), 'true')
  await press('z')
  mark('Mapa libre')
  await press('m')
  await a.waitForSelector('#dest[data-lanus]')
  await shot(a, 'mapa-lanus')
  const stops = await a
    .locator('#dest button[data-group="lanus"]')
    .evaluateAll((list) => list.slice(0,7).map((b) => Number(b.dataset.to)))
  console.log(stops)
  await a.click('#z-travel')
  await until(a, () => demo.p.z < 3100)
  await press('m')
  await a.click('#z-travel')
  await until(a, () => demo.p.z > 3100)
  await a.evaluate(() => Object.assign(demo.state, { hour: 15, rain: 0, sky: 0, auto: false }))
  for (const [i, key] of ['estacion', 'bingo', 'pampas', 'paso', 'puente', 'este', 'darsenas'].entries()) {
    mark('Mirar ' + key)
    await a.evaluate((i) => demo.go(i), stops[i])
    await ready()
    await shot(a, 'sur-' + key)
  }
  for (const [t, rise] of [
    [21, -3.65],
    [94, 6.8],
  ]) {
    mark('Cruce ' + t)
    await a.evaluate(([t,base]) => {
      Object.assign(demo.p, {
        x: -2 - 0.96 * 32 - 0.28 * t,
        z: base - 0.28 * 32 + 0.96 * t,
        a: Math.atan2(0.96, 0.28),
        pitch: 0,
      })
    }, [t,baseLanus])
    await press('Shift')
    await a.keyboard.down('w')
    const lateral = (base) => (demo.p.x + 2) * 0.96 + (demo.p.z - base) * 0.28
    await until(a, base => (demo.p.x + 2) * 0.96 + (demo.p.z - base) * 0.28 > -9,baseLanus)
    await a.keyboard.up('w')
    const y = await a.evaluate(() => demo.p.y)
    console.log('Altura', y)
    assert(Math.abs(y - 1.715 - rise) < 0.12)
    await shot(a, 'sur-cruce' + t)
    await a.keyboard.down('w')
    await until(a, base => (demo.p.x + 2) * 0.96 + (demo.p.z - base) * 0.28 > 30,baseLanus)
    await a.keyboard.up('w')
    console.log('Cruce completo', await a.evaluate(lateral,baseLanus))
  }
  assert.deepEqual(errors, [])
  console.log('Lanús OK')
})
