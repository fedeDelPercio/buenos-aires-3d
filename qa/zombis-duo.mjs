import { chromium } from 'playwright'
import { host } from '../online/local.mjs'
import assert from 'node:assert/strict'

// Uses the real room service in both modes. The local route needs build:web.
const site = process.env.BA_SITE ? null : host()
const base = process.env.BA_SITE || 'http://127.0.0.1:5277/'
const tag = process.env.BA_SITE ? 'web' : 'local'
const sessions = process.argv.includes('--sesiones')
const pages = [],
  errors = []
let step = 'Abrir dos sesiones de Chrome'
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: [
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ],
})
const shot = (page, name) =>
  page.screenshot({ path: 'qa/zombis-duo-' + tag + '-' + name + '.jpg', timeout: 60000, quality: 93 })
const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 115000 })
const state = (page) =>
  page.evaluate(() => {
    const { pulso, online, p, state } = demo
    const { z, sim } = pulso
    const { stage, mission, leader, level, wave, kills, bites, out } = z.status
    return {
      uid: state.uid,
      transport: online.status.transport,
      fps: Math.round(state.fps),
      mode: state.mode,
      drive: p.drive,
      ride: p.shared?.uid,
      hp: z.status.carHP,
      stage,
      mission,
      leader,
      level,
      wave,
      kills,
      bites,
      out,
      shots: sim.sequence,
      slot: sim.slot,
      player: [p.x, p.z],
      friend: p.friends?.map((q) => [q.uid, q.x, q.z, q.pulse?.mission]),
      horde: z.list
        .slice(0, 6)
        .map((q) => [q.id, q.x.toFixed(1), q.z.toFixed(1), q.hp, q.dead, q.bite, q.victim]),
    }
  })
async function open(hash = '') {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 0.75 })
  pages.push(page)
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => {
    console.error(e.message, e.stack?.slice(0, 300))
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error('Chrome', m.text().slice(-220))
  })
  const url = new URL(base)
  url.search = hash ? '?qa&liviano&zombis' : '?qa&liviano'
  url.hash = hash
  await page.goto(url.href, { waitUntil: 'commit', timeout: 95000 })
  await page.waitForFunction(() => !!window.demo?.pulso, null, { timeout: 200000 })
  await page.evaluate(() => {
    if (!demo.pulso.z) throw Error('No se cargó el modo zombis. Verificá la compilación web.')
    demo.state.quality = 0.74
    window.dispatchEvent(new Event('resize'))
  })
  await until(page, () => demo.state.time > 1 || demo.state.mode === 'brote')
  return page
}
try {
  const a = await open()
  if (sessions) {
    await a.keyboard.press('i')
    await a.waitForSelector('#bag3d')
    await shot(a,'mochila')
    await a.keyboard.press('i')
  }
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

  step = 'Elegir la dificultad y enviar la invitación'
  await a.waitForSelector('#brote')
  assert.equal(await a.locator('#brote [data-level]').count(), 5)
  await a.click('#brote [data-level="1"]')
  await shot(a, 'selector')
  await a.click('#z-start')
  await until(a, () => !!demo.pulso.z.status.mission)
  const { uid, mission, level } = await state(a)
  assert.equal(level, 1)
  step = 'Unirse a la partida activa desde otro navegador'
  await until(b, (m) => demo.p.friends.some((q) => q.pulse?.mission === m && q.pulse.z), mission)
  await until(b, () => document.getElementById('z-start').textContent.includes('Unirme'))
  await b.waitForSelector('#brote')
  if (sessions) {
    step = 'Dos partidas independientes y selección del anfitrión'
    const row = '#z-sessions button[data-mission="' + mission + '"]'
    assert.equal(await b.locator(row).count(),1)
    assert.match(await b.innerText('#z-players-list'), /Luz/)
    await until(a,()=>demo.pulso.z.status.incoming.length > 0)
    await shot(a,'preaviso')
    await b.click('#z-create')
    await b.click('#brote [data-level="1"]')
    await b.click('#z-start')
    await until(b,m=>demo.pulso.z.active && demo.pulso.z.status.mission !== m,mission)
    const second = (await state(b)).mission
    await until(a,m=>demo.p.friends.some(q=>q.pulse?.host && q.pulse.mission===m),second)
    assert.equal((await state(a)).mission,mission)
    await b.keyboard.press('z')
    await b.click(row)
    assert.equal(await b.locator('#z-sessions button').count(),2)
    await shot(b,'sesiones')
  }
  await b.click('#z-start')
  await until(b, (m) => demo.pulso.z.status.mission === m, mission)
  await until(a, (m) => demo.p.friends.some((q) => q.pulse?.mission === m), mission)
  for (const page of pages) {
    await until(page, () => demo.pulso.z.status.stage === 'fight' && demo.pulso.z.list.length >= 2)
    const q = await state(page)
    assert.equal(q.level, 1)
    assert.equal(q.wave, 1)
    assert.equal(q.mission, mission)
    assert.equal(q.leader, page === a ? '' : uid)
    assert.equal(q.kills, 0)
  }
  console.log('Misma misión, dificultad y horda inicial')

  if (sessions) {
    step = 'El menú del host no congela el mundo ni la puntuación'
    await a.keyboard.press('z')
    await until(a,()=>document.querySelectorAll('#z-players-list li').length===2)
    const pos = await b.evaluate(()=>demo.pulso.z.list.map(o=>[o.id,o.x,o.z]))
    await until(b,before=>demo.pulso.z.list.some(o=> {
      const old = before.find(v=>v[0]===o.id)
      return old && Math.hypot(old[1]-o.x,old[2]-o.z)>0.55
    }),pos)
    const guest = (await state(b)).uid
    await b.evaluate(()=>demo.pulso.z.impact(new Map([[demo.pulso.z.list.at(-1).id,true]])))
    for (const page of pages) await until(page,uid=>demo.pulso.z.status.team.find(r=>r[0]===uid)?.[3]===1,guest)
    await shot(a,'jugadores')
    await a.keyboard.press('z')
    await b.keyboard.press('Space')
    await until(b,()=>demo.p.jump>1.4)
    await until(a,()=>demo.p.friends[0].y>2.5)
    await until(b,()=>!demo.p.airborne)
    await shot(b,'puntaje')
    console.log('OK partidas, vista previa, movimiento con menú abierto, bajas del invitado y salto compartido')
  } else if (process.argv.includes('--revivir')) {
    step = 'Clima independiente del invitado y vuelta al de la sala'
    await b.keyboard.press('t')
    await b.click('[data-sky="1"]')
    await b.keyboard.press('t')
    await until(b, () => demo.state.personalSky && demo.state.sky === 1 && demo.state.rain > 0.48)
    await b.keyboard.press('t')
    await b.click('#roomWeather')
    await b.keyboard.press('t')
    await until(b, () => !demo.state.personalSky && demo.state.sky === demo.online.status.roster[0].sky)
    console.log('Clima personal y vuelta al compartido OK')
    step = 'Caída del anfitrión'
    await b.evaluate(() => Object.assign(demo.p, { x: 15, z: -81, a: -Math.PI / 2, pitch: -0.15 }))
    await until(a, () => demo.p.friends[0]?.x > 14.8 && demo.pulso.z.list.some((o) => o.kind === 3))
    await a.evaluate(() => {
      const { p, pulso } = demo
      for (const o of pulso.z.list) {
        o.pace = 0.001
        if (o.kind === 3) Object.assign(o, { x: p.x, z: p.z + 0.76, bite: 0, rest: 0, victim: 0 })
      }
    })
    await until(a, () => demo.pulso.z.status.out)
    await a.evaluate(() => {
      for (const o of demo.pulso.z.list)
        Object.assign(o, { x: 22, z: -65 + o.id, pace: 0.001, bite: 0, victim: 0 })
    })
    step = 'El invitado se acerca y reanima al anfitrión'
    await b.evaluate(() => Object.assign(demo.p, { x: 10.7, z: -81, a: -Math.PI / 2, pitch: -0.25 }))
    await until(b, () => document.querySelector('#interact').textContent.includes('Reanimar'))
    await b.keyboard.press('e')
    await until(b, () => demo.pulso.z.status.progress > 5)
    await shot(b, 'rescate')
    await until(a, () => !demo.pulso.z.status.out && demo.pulso.z.status.bites === 2)
    await until(b, () => !demo.pulso.z.status.rescue && demo.pulso.z.status.team.some((t) => t[1] === 2))
    console.log('Anfitrión reanimado por invitado con una vida, sincronizado en ambas sesiones')
  } else if (process.argv.includes('--salud')) {
    step = 'Superzombi y mordida del invitado'
    await until(b, () => demo.pulso.z.list.some((o) => o.kind === 3 && o.hp > 0))
    const guest = (await state(b)).uid
    await a.evaluate(() => {
      const { p, pulso } = demo
      const { x, z } = p.friends[0]
      Object.assign(p, { x: x + 6, z: z - 5 })
      for (const o of pulso.z.list) {
        o.pace = 0.01
        if (o.kind === 3) Object.assign(o, { x, z: z + 0.7, victim: 0, bite: 0, rest: 0 })
      }
    })
    await until(b, () => demo.pulso.z.status.bites === 1)
    await b.keyboard.press('m')
    await b.click('#dest [data-to="2"]')
    await until(b, () => document.querySelector('#interact').textContent.includes('Entrar'))
    await b.keyboard.press('e')
    await until(b, () => demo.p.indoors)
    await b.keyboard.press('e')
    await until(b, () => demo.hands.ready() && demo.hands.status.held === 'pizza')
    assert.equal((await state(b)).bites, 1)
    step = 'Confirmar curación en los dos navegadores'
    await b.keyboard.press('Space')
    for (const page of pages)
      await until(
        page,
        (uid) => demo.pulso.z.status.team.some((t) => t[0] === uid && t[1] === 0 && t[2] === 1),
        guest,
      )
    await shot(b, 'vida')
    assert.equal((await state(a)).bites, 0)
    assert.equal((await state(b)).bites, 0)
    step = 'Mapa del equipo con un compañero a más de un kilómetro'
    await a.keyboard.press('m')
    await a.click('[data-cat="barrios"]')
    await a.locator('#dest [data-to]:visible').filter({ hasText: 'Paseo del Faro' }).click()
    await until(b, () => demo.p.mapFriends.some((q) => q.x > 1300))
    await b.keyboard.press('m')
    await b.click('[data-cat="equipo"]')
    await until(b, () => document.querySelector('#listaEquipo strong')?.textContent.includes('km'))
    await b.waitForTimeout(500)
    assert.equal(await b.locator('#listaEquipo > div:visible').count(), 1)
    await shot(b, 'equipo')
    console.log('Equipo', await b.locator('#listaEquipo').innerText())
    await a.keyboard.press('m')
    await a.locator('#dest [data-to]:visible').filter({ hasText: 'Plaza del Tango' }).click()
    await until(b, () => demo.p.mapFriends.some((q) => q.z > 1200))
    await b.waitForTimeout(500)
    await shot(b, 'equipoSur')
    await b.keyboard.press('m')
    await shot(b, 'radar')
    assert.equal((await state(b)).mission, mission)
    console.log('OK vida del invitado, confirmación única, mapa y radar')
  } else if (process.argv.includes('--auto')) {
    step = 'El invitado conduce y el anfitrión viaja de acompañante'
    await b.evaluate(() => {
      const { p, vehicles } = demo
      const car = vehicles.find((v) => v.netId === 9701)
      Object.assign(p, { x: car.x + 1.84, z: car.z, a: car.a - Math.PI / 2, pitch: -0.13 })
    })
    await until(b, () => demo.nearest(demo.p)?.netId === 9701)
    await b.keyboard.press('e')
    await until(b, () => demo.p.drive && demo.pulso.z.status.carHP > 0)
    await until(a, () => demo.p.friends.some((v) => v.drive && !v.exchange && v.pulse?.z))
    await a.evaluate(() => {
      const { p } = demo
      const v = p.friends.find((v) => v.drive)
      Object.assign(p, { x: v.x - 1.91, z: v.z, a: v.a + Math.PI / 2, pitch: -0.1 })
    })
    await until(a, () => demo.online.prompt().includes('Viajar con'))
    await a.keyboard.press('e')
    await until(a, () => demo.p.shared?.car?.netId === 9701)
    await until(b, () => demo.p.friends.some((q) => q.rideId === demo.state.uid))
    console.log('Acompañante confirmado por el conductor')
    // Move the occupied vehicle as a unit. The other client gets its
    // position and every hit exclusively through the room transport.
    step = 'Compartir el auto en el extremo norte'
    await b.evaluate(() => {
      const { p } = demo
      for (const v of [p, p.car]) Object.assign(v, { x: 139, z: -881, a: Math.PI / 2, speed: 0 })
    })
    await until(a, () => demo.p.z < -870 && demo.p.shared?.car?.netId === 9701)
    await shot(a, 'pasajero')
    await shot(b, 'chofer')
    await a.evaluate(() => {
      const v = demo.p.shared.car
      for (const [i, q] of demo.pulso.z.list.filter((o) => !o.dead).entries()) {
        Object.assign(q, {
          x: v.x - 1.5 + 0.8 * Math.floor(i / 2),
          z: v.z + 1.5 * (i % 2 ? 1 : -1),
          bite: 0,
          victim: 0,
          prey: null,
          bodyTarget: false,
        })
      }
    })
    step = 'Sincronizar daños, coordenadas y abandono del auto'
    await until(b, () => demo.pulso.z.list.some((q) => q.z < -870 && q.carStrike))
    for (const page of pages) {
      await until(page, () => demo.pulso.z.status.carHP > 0 && demo.pulso.z.status.carHP < 90)
      assert.equal((await state(page)).mission, mission)
    }
    await shot(b, 'ataque-auto')
    await until(b, () => demo.pulso.z.health(demo.vehicles.find((v) => v.netId === 9701)) === 0)
    for (const page of pages) {
      await until(page, () => !demo.p.change && !demo.p.drive && !demo.p.shared)
      const s = await state(page)
      assert.equal(s.mission, mission)
      assert(s.player[1] < -870)
      assert.equal(
        await page.evaluate(() => demo.pulso.z.health(demo.vehicles.find((v) => v.netId === 9701))),
        0,
      )
    }
    console.log('OK 2 clientes, cambio de barrio con acompañante, asedio, daño compartido y evacuación')
  } else {
    step = 'Ver un mismo zombi desde el puesto del invitado'
    const [x, z] = (await state(b)).player
    // Place one moving actor in the clear strip of grass beside the guest.
    // Only the host sets up positions. No edits to health, AI, shots or messages.
    const id = await a.evaluate(
      ([x, z]) => {
        const game = demo.pulso.z
        const actor = game.list.find((q) => q.id % 5 !== 1 && !q.dead && !q.victim && !q.bite)
        if (!actor) throw Error('No hay un zombi libre para la prueba')
        function place() {
          if (actor.dead || game.status.stage !== 'fight' || game.status.kills) return
          actor.x = x
          actor.z = z + 4.2
          requestAnimationFrame(place)
        }
        place()
        return actor.id
      },
      [x, z],
    )
    await until(
      b,
      (id) => demo.pulso.z.list.some((q) => q.id === id && Math.hypot(q.x - demo.p.x, q.z - demo.p.z) < 4.6),
      id,
    )
    await b.evaluate((id) => {
      const { p, pulso } = demo
      function face() {
        const q = pulso.z.list.find((q) => q.id === id)
        if (!q || q.dead || pulso.z.status.kills || pulso.z.status.stage !== 'fight') return
        p.a = Math.atan2(q.x - p.x, q.z - p.z)
        p.pitch = Math.atan2(1.62 - p.y, Math.hypot(q.x - p.x, q.z - p.z))
        requestAnimationFrame(face)
      }
      face()
    }, id)
    await b.mouse.move(480, 270)
    await b.mouse.down({ button: 'right' })
    await until(b, () => demo.pulso.sim.aim === 1 && !demo.pulso.sim.lower)
    await shot(b, 'invitado')
    step = 'Sincronizar una baja del invitado en ambos sentidos'
    await b.mouse.click(480, 270)
    await until(b, () => demo.pulso.sim.sequence > 0)
    await b.mouse.up({ button: 'right' })
    for (const page of pages) {
      await until(page, () => demo.pulso.z.status.kills > 0)
      const q = await state(page)
      assert.equal(q.kills, 1)
      assert.equal(q.shots, page === a ? 0 : 1)
      assert(await page.evaluate((id) => !demo.pulso.z.list.some((q) => q.id === id && !q.dead), id))
    }
    console.log('Una baja replicada, mismo zombi en ambos clientes', id)
    await shot(b, 'baja')

    step = 'Mordidas independientes y eliminación del invitado'
    // Bring the next pursuer within reach and let the game resolve attacks.
    await a.evaluate(
      ([x, z]) => {
        const { p, pulso } = demo
        Object.assign(p, { x: x + 4, z: z - 6, a: Math.atan2(-4, 6), pitch: -0.08 })
        const q = pulso.z.list.find((q) => !q.dead && q.id % 5 !== 1 && !q.victim)
        if (!q) throw Error('La horda quedó sin atacante para el invitado')
        Object.assign(q, { x, z: z + 0.7, bite: 0, victim: 0 })
      },
      [x, z],
    )
    await until(b, () => demo.pulso.z.status.bites >= 1)
    assert.equal((await state(a)).bites, 0)
    await shot(a, 'ataque')
    await until(b, () => demo.pulso.z.status.bites === 3 && demo.pulso.z.status.out)
    const survivor = await state(a)
    assert.equal(survivor.stage, 'fight')
    assert(!survivor.out && survivor.bites < 3)
    console.log('Tres mordidas dejan fuera al invitado. Anfitrión en juego con', survivor.bites)
    await shot(b, 'fuera')
  }
  step = 'Finalizar la partida y abandonar la sala'
  await a.keyboard.press('q')
  for (const page of pages)
    await until(
      page,
      () => demo.pulso.z.status.stage === 'free' && !demo.pulso.z.status.mission && !demo.pulso.z.list.length,
    )
  await b.keyboard.press('n')
  await b.click('#salirSala')
  await until(a, () => demo.online.status.roster.length === 1)
  assert.deepEqual(errors, [])
  console.log('Fin de la partida, limpieza y salida de sala OK')
} catch (error) {
  console.error('Falló', step)
  for (const [i, page] of pages.entries()) {
    console.error(await state(page).catch(() => null))
    await shot(page, 'error-' + i).catch(() => null)
  }
  throw error
} finally {
  await browser.close()
  site?.close()
}
