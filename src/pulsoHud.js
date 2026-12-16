import { T, camera, clamp } from './engine.js'
import { iconoArcade } from './iconosArcade.js'
import { equipos } from './pulsoSim.js'
import './pulso.css'

const $ = (s) => document.getElementById(s)
const icon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/></svg>'
const set = (id, v) => {
  const el = $(id)
  if (el.textContent !== String(v)) el.textContent = v
}
const ends = new Set(['won', 'lost'])
export function indicadorPulso(key, press) {
  $('street').insertAdjacentHTML(
    'beforebegin',
    '<div id="p-tools" role="group" aria-label="Equipo"><button id="p-mode" class="tool" title="Alternar modo FPS (Q)" aria-label="Alternar modo FPS">' +
      icon +
      '<span>Equipo</span><kbd>Q</kbd></button></div>',
  )
  $('controls')
    .querySelector('dl')
    .insertAdjacentHTML(
      'beforeend',
      [
        'Z|Hordas de zombis',
        'Tab|Elegir equipo en cualquier momento',
        'Q|Equipar o guardar en la calle',
        'F|Iniciar o cancelar la defensa con drones',
        'Clic|Disparar',
        'Clic der.|Mantener la mira',
        'R|Recargar en modo FPS',
        '1 · 2 · 3|Cambiar de equipo',
        '4 · 5 · 6|Piñas, cuchillo y granada de pulso',
        'E|Reponer munición en una armería',
        'C|Agacharse en modo FPS',
        'Espacio|Saltar en modo FPS',
      ]
        .map((s) => '<div><dt>' + s.split('|')[1] + '</dt><dd><kbd>' + s.split('|')[0] + '</kbd></dd></div>')
        .join(''),
    )
  $('hud').insertAdjacentHTML(
    'beforeend',
    `
 <div id="p-ui" hidden>
  <canvas id="p-aim"></canvas>
  <div id="p-hurt"></div>
  <div id="p-top"><b id="p-wave"></b><span id="p-count"></span><strong id="p-score"></strong><button id="p-cancel" type="button"><kbd>F</kbd><span id="p-cancel-name">Cancelar defensa</span></button></div>
  <div id="p-end" hidden><small>DEFENSA DEL OBELISCO</small><h2 id="p-head"></h2><b id="p-total"></b><span id="p-log"></span></div>
  <button id="p-play"><kbd>F</kbd><span id="p-go"></span></button>
  <div id="p-kit">
   <div id="p-shield"><svg width="14" height="15" viewBox="0 0 20 22"><path fill="currentColor" d="M10 1L1 5v6q1 6 9 10 8-4 9-10V5Z"/></svg><b id="p-hp"></b><i><u></u></i></div>
   <div id="p-read"><div><span id="p-kind"></span><b id="p-name"></b></div><strong id="p-left"></strong><em id="p-stock"></em></div>
   <div id="p-ammo"><i></i></div>
   <nav id="p-slots">${equipos.map((e, i) => '<button title="' + e.name + '" aria-label="' + e.name + '"><b>' + (i + 1) + '</b>' + (e.kind ? iconoArcade(e.kind) : '<svg viewBox="0 0 54 20"><path fill="currentColor" d="' + ['M1 8h9l5-3h7V2h8v3h10l3 2h10v4H31l-1 6h-5l-1-6h-4l-4 7h-4l1-7-12 3Z', 'M1 6h14l3-2h32v8h-7l-3 2H27l-5-3h-3l-4 7H9l3-7-11 3Z', 'M1 6h13l3-2h7V1h12v4h6v2h11v3H32l-3 5h-7l-1-4h-2l-5 7h-4l3-7-12 2Z'][i] + '"/></svg>') + '</button>').join('')}</nav>
  </div>
  <div id="p-guide"><b>Clic</b> Disparar <b>Derecho</b> Mira <b>R</b> Recargar <b>Tab</b> Equipo</div>
  <div id="p-mobile"><button id="p-focus" aria-label="Mira">${icon}</button><button id="p-refill">R</button><button id="p-fire">Disparar</button><button id="p-jump">↑</button></div>
 </div>`,
  )
  const cv = $('p-aim'),
    c = cv.getContext('2d'),
    world = new T.Vector3()
  let hit = 0,
    points = '',
    kill = false,
    damage = 0,
    angle = 0,
    ratio = 1,
    w = 0,
    h = 0,
    last = -1
  $('p-play').onclick = () => key('KeyF')
  $('p-cancel').onclick = () => key('cancelDefense')
  $('p-mode').onclick = () => key('KeyQ')
  const slots = [...$('p-slots').children]
  slots.forEach((b, i) => (b.onclick = () => key('Digit' + (i + 1))))
  $('p-refill').onclick = () => key('KeyR')
  $('p-jump').onclick = () => key('Space')
  $('p-focus').onclick = () => {
    press(2, $('p-focus').classList.toggle('on'))
  }
  $('p-fire').onpointerdown = (e) => {
    $('p-fire').setPointerCapture(e.pointerId)
    press(0, true)
  }
  $('p-fire').onlostpointercapture = () => press(0, false)
  const hpBar = $('p-shield').querySelector('u'),
    ammoBar = $('p-ammo').firstChild
  function show(value) {
    $('p-ui').hidden = !value
    $('hud').toggleAttribute('data-pulso', value)
    $('p-mode').setAttribute('aria-pressed', String(value))
    $('p-mode').querySelector('span').textContent = value ? 'Guardar' : 'Equipo'
    damage = hit = 0
  }
  function elapse(dt) {
    hit = Math.max(0, hit - dt)
    damage = Math.max(0, damage - dt)
  }
  function update(dt, sim, game, targets, invite, guest) {
    const { stage, hp, wave, timer, score, combo, bonus, best, shots, hits, coop } = game
    const end = ends.has(stage),
      practice = stage === 'free'
    if (w !== innerWidth || h !== innerHeight) {
      w = innerWidth
      h = innerHeight
      ratio = Math.min(1.65, devicePixelRatio)
      cv.width = w * ratio
      cv.height = h * ratio
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    const { slot, gun, aim, stock, left, reload } = sim
    if (last !== slot) {
      last = slot
      $('p-ui').style.setProperty('--beam', gun.css)
      slots.forEach((b, i) => b.setAttribute('aria-pressed', String(slot === i)))
      set('p-kind', gun.type)
      set('p-name', gun.name)
      set('p-fire', gun.kind === 'orb' ? 'Lanzar' : gun.kind ? 'Golpear' : 'Disparar')
      $('p-focus').hidden = $('p-refill').hidden = !!gun.kind
      $('p-guide').innerHTML = gun.kind
        ? '<b>Clic</b> ' +
          (gun.kind === 'orb' ? 'Lanzar' : 'Golpear') +
          ' <b>Tab</b> Equipo <b>M</b> Armerías'
        : '<b>Clic</b> Disparar <b>Derecho</b> Mira <b>R</b> Recargar <b>Tab</b> Equipo'
    }
    $('p-focus').classList.toggle('on', sim.sight)
    set('p-left', gun.unlimited ? '∞' : String(left).padStart(2, '0'))
    set('p-stock', gun.kind ? (gun.unlimited ? '' : '/ ' + gun.max) : '/ ' + stock)
    set('p-hp', Math.ceil(hp))
    hpBar.style.transform = 'scaleX(' + hp / 100 + ')'
    $('p-shield').style.color = hp <= 30 ? '#ff766a' : '#9deaff'
    ammoBar.style.transform = 'scaleX(' + (reload >= 0 ? reload : left / gun.max) + ')'
    $('p-read').style.color = left < gun.max * 0.24 ? '#ff9655' : 'white'
    $('p-top').hidden = practice || end
    $('p-shield').hidden = practice || end
    $('p-end').hidden = !end
    $('p-play').classList.toggle('optional', practice && !invite)
    $('p-play').hidden =
      !end && (!practice || aim > 0.18 || reload >= 0 || sim.run > 0.22 || sim.time - sim.lastShot < 0.85)
    $('p-guide').hidden = aim > 0.28 || reload >= 0 || (!practice && !end)
    $('p-kit').classList.toggle('focus', aim > 0.7)
    if (practice || end)
      set('p-go', invite ? 'Sumarme a la defensa' : end ? 'Volver a jugar' : 'Misión · Defender la plaza')
    if (end) {
      set('p-head', stage === 'won' ? 'Plaza defendida' : 'Escudo agotado')
      set('p-total', score + ' puntos  ·  Récord ' + best)
      set(
        'p-log',
        wave +
          ' / 5 oleadas   ·   ' +
          game.kills +
          ' drones   ·   ' +
          (shots ? Math.round((hits * 100) / shots) : 0) +
          '% de aciertos',
      )
    } else if (!practice) {
      set('p-cancel-name', guest ? 'Salir de la defensa' : coop ? 'Cancelar para todos' : 'Cancelar defensa')
      set('p-wave', (coop ? 'Equipo  ·  ' : '') + 'Oleada ' + wave + ' / 5')
      set(
        'p-count',
        timer > 0
          ? 'En ' + Math.ceil(timer) + ' s'
          : targets.length + ' ' + (targets.length === 1 ? 'dron' : 'drones'),
      )
      set('p-score', score + ' pts' + (bonus > 0 && combo > 1 ? '  ×' + combo : ''))
    }
    c.clearRect(0, 0, w, h)
    elapse(dt)
    $('p-hurt').style.opacity = String(
      clamp(damage * 1.7) + (hp < 26 && !end ? 0.16 + 0.06 * Math.sin(sim.time * 6) : 0),
    )
    if (end) return
    const x = w * 0.5,
      y = h * 0.5,
      limX = x * 0.82,
      limY = y * 0.67
    c.lineCap = 'round'
    c.lineWidth = 2
    c.shadowColor = '#051222'
    c.shadowBlur = 3
    for (const o of targets) {
      world.set(o.x, o.y, o.z).project(camera)
      let dx = world.x * x,
        dy = -world.y * y
      if (world.z > 1) {
        dx = -dx
        dy = -dy
      }
      if (world.z > 1 || Math.abs(dx) > x * 0.96 || Math.abs(dy) > y * 0.9) {
        const a = Math.atan2(dy, dx)
        c.save()
        c.translate(x + Math.cos(a) * limX, y + Math.sin(a) * limY)
        c.rotate(a)
        c.fillStyle = o.charge > 0.38 ? '#ff685a' : '#ffd964'
        c.beginPath()
        c.moveTo(7, 0)
        c.lineTo(-6, 6)
        c.lineTo(-3, 0)
        c.lineTo(-6, -6)
        c.fill()
        c.restore()
        continue
      }
      const rad = (o.r * y) / (camera.position.distanceTo(o) * Math.tan((camera.fov * Math.PI) / 360))
      const size = o.kind === 2 ? 87 : 36
      const bx = Math.round(x + dx - size / 2),
        by = Math.round(y + dy - rad - 9)
      if (aim > 0.6 && Math.hypot(dx, dy) > h * 0.37 && slot === 2) continue
      c.fillStyle = '#07101bce'
      c.fillRect(bx - 1, by - 1, size + 2, 5)
      c.fillStyle = o.charge > 0.25 ? '#ff7258' : '#ffd561'
      c.fillRect(bx, by, (size * o.hp) / o.max, 3)
      if (o.charge > 0.01) {
        c.fillStyle = '#ff7659'
        c.fillRect(bx, by + 5, size * o.charge, 2)
      }
    }
    c.save()
    c.translate(x, y)
    c.textAlign = 'center'
    c.fillStyle = c.strokeStyle = 'white'
    c.font = 'bold 13px Inter, sans-serif'
    if (damage > 0) {
      c.save()
      c.rotate(angle + camera.rotation.y - Math.PI)
      c.strokeStyle = '#ff705c'
      c.lineWidth = 4
      c.beginPath()
      c.arc(0, 0, 90, 4.28, 5.15)
      c.stroke()
      c.restore()
    }
    if (reload >= 0) {
      c.beginPath()
      c.arc(0, 0, 19, -Math.PI / 2, (reload * 2 - 0.5) * Math.PI)
      c.strokeStyle = gun.css
      c.lineWidth = 3
      c.stroke()
      c.fillText('Recargando', 0, 43)
    } else if (aim < 0.68) {
      const gap = clamp(sim.spread * h * 0.49 + sim.kick * 7, 4, 50)
      c.save()
      c.globalAlpha = clamp((0.68 - aim) * 2)
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2)
        c.beginPath()
        c.moveTo(gap + 2, 0)
        c.lineTo(gap + 8, 0)
        c.stroke()
      }
      c.beginPath()
      c.arc(0, 0, 1.45, 0, 7)
      c.fill()
      c.restore()
    }
    if (hit > 0) {
      if (hit > 0.22) {
        c.save()
        c.rotate(Math.PI / 4)
        c.strokeStyle = kill ? '#ff9266' : '#fff'
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2)
          c.beginPath()
          c.moveTo(6, 0)
          c.lineTo(12, 0)
          c.stroke()
        }
        c.restore()
      }
      c.fillStyle = '#ffdf66'
      c.globalAlpha = clamp(hit * 5)
      c.fillText(points, 0, 66 - (0.46 - hit) * 24)
    }
    c.restore()
  }
  return {
    show,
    elapse,
    update,
    hit(value, silent = false) {
      points = value && !silent ? '+' + value : ''
      kill = !!value
      hit = 0.46
    },
    hurt(a) {
      damage = 0.57
      angle = a
    },
  }
}
