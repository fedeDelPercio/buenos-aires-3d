import { check } from './lanus-browser.mjs'
import assert from 'node:assert/strict'
await check(async ({ open, until, shot, state, mark, errors, pages, tag }) => {
  const a = await open()
  await a.keyboard.press('z')
  await a.click('#z-room')
  await a.fill('#apodo', 'Luz')
  await a.click('#crearSala')
  await until(a, () => demo.online.status.uid && document.querySelector('#linkSala').value)
  const invite = new URL(await a.inputValue('#linkSala'))
  assert(invite.searchParams.has('zombis'))
  const hash = invite.hash
  assert.match(hash, /^#sala=[0-9a-f]{24}$/)
  await a.click('#z-return')
  const b = await open(hash)
  for (const page of pages) await until(page, () => demo.online.status.roster.length === 2)
  await until(b, () => demo.online.status.cityStamp > 0)
  console.log('Dos jugadores en la misma sala', tag)

  mark('Elegir la dificultad y enviar la invitación')
  await a.waitForSelector('#brote')
  assert.equal(await a.locator('#brote [data-level]').count(), 5)
  await a.click('#brote [data-level="1"]')
  await shot(a, 'selector')
  await a.click('#z-start')
  await until(a, () => !!demo.pulso.z.status.mission)
  const { mission } = await state(a)
  mark('Sumar invitado en Capital')
  await until(b, () => document.getElementById('z-start').textContent.includes('Unirme'))
  await b.click('#z-start')
  await until(b, (m) => demo.pulso.z.status.mission === m, mission)
  await until(a, () => demo.pulso.z.status.team.length === 2)
  mark('Completar cinco oleadas')
  // Feed successful hits through the public game hooks. All timers, networking,
  // scoring, spawn selection and victory checks run normally.
  await a.evaluate(() => {
    window.beat = setInterval(() => {
      const z = demo.pulso.z
      if (z.status.stage === 'won') return clearInterval(window.beat)
      const mobs = z.list.filter((o) => !o.dead && o.hp > 0)
      if (mobs.length) z.impact(new Map(mobs.map((o) => [o.id, true])))
    }, 65)
  })
  for (let wave = 1; wave <= 5; wave++) {
    await until(a, (n) => demo.pulso.z.status.wave >= n, wave)
    console.log('Oleada', wave, 'fps H', (await state(a)).fps, 'I', (await state(b)).fps)
  }
  await until(a, () => demo.pulso.z.status.stage === 'won')
  await until(b, () => demo.pulso.z.status.stage === 'won')
  await shot(a, 'capital-ganada')
  mark('Pasar de mapa juntos')
  await a.click('#z-next')
  await until(a, () => demo.p.z > 3100 && demo.pulso.z.status.map === 'lanus')
  await until(b, () => demo.p.z > 3100 && demo.pulso.z.status.map === 'lanus')
  await until(b, () => demo.pulso.z.list.length > 1 && demo.pulso.z.list.every((o) => o.z > 3100))
  assert.equal((await state(a)).mission, (await state(b)).mission)
  await shot(b, 'sur-invitado')
  mark('El anfitrión reconoce el techo sobre el que está su compañero')
  const id = await b.evaluate(() => {
    const v = demo.vehicles.find((o) => o.parked && o.bus && o.z > 3500)
    Object.assign(demo.p, { x: v.x, z: v.z, a: 0, jump: 3.23, roof: v, airborne: false })
    return v.netId
  })
  await until(a, (id) => demo.p.friends.some((q) => q.roofId === id), id)
  await until(b, () => demo.pulso.z.status.carHP != null)
  assert.equal(await b.evaluate(() => demo.pulso.z.status.bites), 0)
  await a.keyboard.press('q')
  await until(b, () => !demo.pulso.z.active)
  await b.keyboard.press('z')
  await b.waitForSelector('[data-zmap="lanus"]')
  assert.equal(await b.getAttribute('[data-zmap="lanus"]', 'aria-pressed'), 'true')
  assert.deepEqual(errors, [])
  console.log('Dos clientes, cinco oleadas, cambio de mapa y progreso persistente OK')
})
