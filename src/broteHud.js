import { niveles, plan } from './horda.js'
import './brote.css'
const $ = (id) => document.getElementById(id)
const set = (id, t) => {
  const el = $(id)
  if (el.textContent !== String(t)) el.textContent = t
}
const hazard =
  '<svg viewBox="0 0 32 32" aria-hidden="true">' +
  [0, 120, 240]
    .map(
      (a) =>
        '<path transform="rotate(' +
        a +
        ' 16 16)" d="M14 2C4 5 8 17 15 15L15 12C9 10 10 5 14 2ZM18 2C28 5 24 17 17 15L17 12C23 10 22 5 18 2Z"/>',
    )
    .join('') +
  '<circle cx="16" cy="16" r="7.7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'
const live = (s) => s.stage === 'count' || s.stage === 'fight'
const mapName = (id) => (id === 'lanus' ? 'Estación Lanús' : 'Capital Federal')
function poster(c, station) {
  const ctx = c.getContext('2d')
  c.width = 1520
  c.height = 400
  ctx.scale(2, 2)
  let seed = 42
  const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const sky = ctx.createRadialGradient(570, 125, 9, 550, 95, 365)
  sky.addColorStop(0, '#fa8c47')
  sky.addColorStop(0.32, '#cd3e26')
  sky.addColorStop(0.7, '#621919')
  sky.addColorStop(1, '#180f14')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 760, 200)
  ctx.fillStyle = '#ffbb78'
  ctx.beginPath()
  ctx.arc(577, 95, 69, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 94; i++) {
    ctx.fillStyle = 'rgba(134,32,18,' + r() * 0.19 + ')'
    ctx.fillRect(300 + r() * 465, r() * 150, r() * 232, 1 + r() * 3)
  }
  for (let i = 0; i < 3; i++) {
    for (let x = 245; x < 780; ) {
      const w = 9 + r() * 32,
        h = 14 + Math.min(155, Math.abs(x - 570)) * (r() * 0.53 + 0.22)
      const y = 149 - h + i * 18
      ctx.fillStyle = ['#7a251e', '#501a1b', '#24131a'][i]
      ctx.fillRect(x, y, w, h + 54)
      ctx.fillRect(x + w * 0.13, y - 5, w * 0.58, 6)
      if (r() < 0.5) ctx.fillRect(x + w * 0.24, y - 16, 1, 14)
      for (let a = x + 3; a < x + w - 2; a += 5)
        for (let b = y + 4; b < 175; b += 6) {
          ctx.fillStyle = r() > 0.9 ? '#ffad606e' : '#110f1970'
          ctx.fillRect(a, b, 2.8, 3)
        }
      x += w + 1
    }
  }
  const path = (pts, col) => {
    ctx.beginPath()
    for (const [x, y] of pts) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = col
    ctx.fill()
  }
  if (station) {
    // The same sunset with a platform roof, catenary and an arriving train.
    ctx.fillStyle = '#25151b'
    for (const x of [455, 648, 721]) {
      ctx.fillRect(x, 40, 4, 113)
      ctx.fillRect(x - 14, 45, 31, 4)
    }
    ctx.strokeStyle = '#36191a'
    ctx.lineWidth = 1.7
    for (const y of [39, 46]) {
      ctx.beginPath()
      ctx.moveTo(330, y - 8)
      ctx.lineTo(456, y + 7)
      ctx.quadraticCurveTo(548, y + 28, 650, y + 7)
      ctx.quadraticCurveTo(696, y + 14, 722, y + 7)
      ctx.lineTo(760, y - 4)
      ctx.stroke()
    }
    path(
      [
        [360, 82],
        [512, 99],
        [510, 105],
        [363, 96],
      ],
      '#231318',
    )
    path(
      [
        [630, 90],
        [760, 58],
        [760, 76],
        [623, 101],
      ],
      '#241318',
    )
    ctx.fillStyle = '#1d1218'
    for (const x of [398, 466, 665, 737]) ctx.fillRect(x, 90, 6, 74)
    path(
      [
        [474, 142],
        [475, 112],
        [540, 79],
        [592, 79],
        [605, 89],
        [608, 149],
        [474, 149],
      ],
      '#150f16',
    )
    ctx.fillStyle = '#e56839'
    for (let i = 0; i < 5; i++) ctx.fillRect(482 + i * 10, 117 - i * 4, 6, 10 + i)
    ctx.fillRect(548, 96, 20, 16)
    ctx.fillRect(573, 96, 20, 16)
    ctx.fillStyle = '#fff1ad'
    for (const x of [547, 594]) {
      ctx.beginPath()
      ctx.arc(x, 122, 3.3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    path(
      [
        [540, 177],
        [548, 32],
        [554, 16],
        [560, 32],
        [568, 177],
      ],
      '#291a1e',
    )
    path(
      [
        [554, 16],
        [560, 32],
        [568, 177],
        [559, 177],
        [555, 32],
      ],
      '#813428',
    )
    ctx.fillStyle = '#ffb770'
    ctx.fillRect(551, 35, 2.2, 4)
  }
  for (let i = 0; i < 44; i++) {
    const x = 285 + r() * 500,
      y = 142 + r() * 55,
      k = 0.34 + r() * 0.84
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(k, k)
    ctx.rotate((r() - 0.5) * 0.72)
    const dark = '#130f14'
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.ellipse(1, -11, 6, 9, 0.23, 0, Math.PI * 2)
    ctx.fill()
    path(
      [
        [-7, 0],
        [5, -6],
        [13, -3],
        [10, 50],
        [-12, 62],
        [-16, 6],
      ],
      dark,
    )
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(8, 0)
      ctx.rotate(-r() * 1.9 + 0.8)
      path(
        [
          [0, -3],
          [15, 0],
          [28, -15],
          [32, -14],
          [21, 6],
          [0, 8],
        ],
        dark,
      )
      for (let j = 0; j < 4; j++) {
        ctx.fillRect(27 + j * 1.7, -18 - r() * 4, 1.5, 10)
      }
      ctx.restore()
    }
    ctx.restore()
  }
  const fade = ctx.createLinearGradient(0, 0, 0, 200)
  fade.addColorStop(0.53, '#10121900')
  fade.addColorStop(1, '#101218')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 760, 200)
  for (let i = 0; i < 34000; i++) {
    ctx.fillStyle = r() < 0.5 ? '#00000021' : '#ffb18515'
    ctx.fillRect(r() * 760, r() * 200, 0.86, 0.85)
  }
  for (let i = 0; i < 117; i++) {
    ctx.fillStyle = '#ff9668bb'
    ctx.fillRect(245 + r() * 500, 70 + r() * 114, 1, 1 + r() * 2)
  }
}
// Keep rows mounted as scores change, including while a player is selecting
// a session with the keyboard. Names are always plain text.
function scoreboard(id, nombre) {
  const list = $(id)
  const rows = new Map()
  let last = ''
  return (team) => {
    const scores = team.map(([uid, bites, , kills]) => [uid, nombre(uid), bites >= 3, kills ?? 0])
    const stamp = JSON.stringify(scores)
    if (last === stamp) return
    last = stamp
    for (const [uid, row] of rows) {
      if (scores.some(([id]) => uid === id)) continue
      row.remove()
      rows.delete(uid)
    }
    for (const [uid, name, down, kills] of scores) {
      let row = rows.get(uid)
      if (!row) {
        row = document.createElement('li')
        row.append(document.createElement('span'), document.createElement('b'))
        list.append(row)
        rows.set(uid, row)
      }
      row.firstChild.textContent = name
      row.lastChild.textContent = kills
      row.title = name + (down ? ' · Necesita ayuda' : '')
      row.classList.toggle('down', down)
      row.classList.toggle('you', name === 'Vos')
    }
    list.classList.toggle('many', scores.length > 4)
  }
}

export function panelZ({
  menu,
  start,
  exit,
  invite,
  state,
  open,
  unlocked = () => false,
  nextMap,
  nombre = (uid) => (uid === state.uid || uid === 'solo' ? 'Vos' : 'Compañero'),
}) {
  $('menu')
    .querySelector('section')
    .insertAdjacentHTML(
      'beforeend',
      `
 <div id="brote" hidden>
  <div class="z-cover"><canvas aria-hidden="true"></canvas>
    <div><small>SUPERVIVENCIA EN MUNDO ABIERTO</small><strong><span id="z-place">Buenos Aires</span><br>infectada</strong></div></div>
  <div class="z-body">
   <div id="z-lobby" hidden>
    <div class="z-row"><b id="z-sessions-label">Partidas en esta sala</b><button type="button" id="z-create">＋ Crear otra</button></div>
    <div id="z-sessions" role="group" aria-labelledby="z-sessions-label"></div>
   </div>
   <div id="z-settings">
   <div id="z-map" role="group" aria-label="Mapa">
    <button type="button" data-zmap="capital"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 28h28M13 28l1-21 2-4 2 4 1 21M3 23v-8h6v8m13 0V12h6v11M14 8h4"/></svg><span><b>Capital Federal</b><small>Campaña · Etapa 1</small></span></button>
    <button type="button" data-zmap="lanus"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="4" width="20" height="20" rx="5"/><path d="M6 15h20M16 9v6M6 9h20M12 24l-6 6m14-6 6 6M9 28h14"/><circle cx="11" cy="19.5" r="1"/><circle cx="21" cy="19.5" r="1"/></svg><span><b>Estación Lanús</b><small id="z-route">Partida libre</small></span></button>
   </div>
   <p id="z-map-note"></p>
   <div class="z-row"><b>Dificultad</b><span id="z-info"></span></div>
   <div class="z-picker">${niveles.map(({ name }, i) => '<button type="button" data-level="' + (i + 1) + '"><span>' + [1, 2, 3, 4, 5].map((n) => '<i style="height:' + (4 + n * 3) + 'px;opacity:' + (n <= i + 1 ? '1' : '.18') + '"></i>').join('') + '</span>' + name + '</button>').join('')}</div>
   <p id="z-desc"></p>
   <div class="z-rules"><b>Sobreviví a cinco hordas.</b> Los trapitos de naranja son superzombis. Usá <b>E</b> para subir a un auto o reanimar a un compañero. <span id="z-food">En <b>M → Comer</b> buscá Güerrín o un café. Pedí con <b>E</b> y hacé clic para recuperar una vida.</span></div>
   </div>
   <div id="z-warning" role="status"></div>
   <div class="z-foot"><button id="z-room"></button><button id="z-start"></button></div>
   <div id="z-roster" hidden>
    <div class="z-row"><b id="z-players"></b><span id="z-wave-label"></span></div>
    <ul class="z-scores" id="z-players-list" aria-label="Bajas por jugador"></ul>
   </div>
  </div>
 </div>`,
    )
  $('hud').insertAdjacentHTML(
    'beforeend',
    `
 <button id="z-enter" title="Modo zombis (Z)" aria-label="Modo zombis">${hazard}<span>Zombis</span><kbd>Z</kbd></button>
 <div id="z-hud" hidden>
  <div id="z-meter"><div id="z-location"></div><div id="z-title">${hazard}<b id="z-round"></b><span id="z-num"></span></div>
  <div id="z-vitals"><div><i></i><i></i><i></i></div><span id="z-bites"></span></div>
  <div id="z-trapito"></div>
  <div id="z-mates"></div>
  <div id="z-car" hidden>
    <div><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 10l2-5h12l2 5 2 2v6h-3v-2H5v2H2v-6l2-2zm0 0h16M5 13h3m8 0h3"/></svg><b id="z-health"></b><span id="z-crushed"></span></div>
    <div id="z-gauge"><i></i></div>
  </div>
  <div id="z-live" hidden>
    <div>Bajas de esta horda</div>
    <ul class="z-scores" id="z-live-list" aria-label="Bajas por jugador en esta horda"></ul>
  </div></div>
  <div id="z-alert"></div>
  <div id="z-mark"></div>
  <div id="z-arrows">${Array.from({ length: 8 }, () => '<i hidden></i>').join('')}</div>
  <div id="z-result" hidden><small id="z-label"></small><strong id="z-summary"></strong><span id="z-stats"></span>
    <p id="z-route-result"></p>
    <button id="z-next" type="button" hidden>Continuar en Lanús →</button>
    <div><button id="z-leave">Volver al paseo</button><button id="z-retry">Jugar de nuevo</button></div>
  </div>
 </div>`,
  )
  const btns = [...document.querySelectorAll('#brote [data-level]')]
  const maps = [...document.querySelectorAll('#brote [data-zmap]')]
  let level = 2,
    mapId = 'capital',
    advanced = false,
    retry = false,
    selection = '',
    current = null,
    stamp = '',
    nextScores = 0,
    markTime = 0,
    cover = ''
  const arrows = [...$('z-arrows').children]
  const lives = [...$('z-vitals').querySelectorAll('i')]
  const cards = new Map()
  const roster = scoreboard('z-players-list', nombre)
  const scores = scoreboard('z-live-list', nombre)
  const key = (q) => q.uid + ':' + q.pulse.mission
  function sessions(s) {
    const offers = invite()
    const hosts = (Array.isArray(offers) ? offers : offers ? [offers] : []).filter(
      (q) => live(q.pulse) && q.pulse.mission !== s.mission,
    )
    if (live(s)) {
      const uid = s.leader || state.uid || 'solo'
      hosts.unshift({ uid, name: nombre(uid), pulse: s, current: true })
    }
    return hosts
  }
  function select(id) {
    selection = id
    refresh(current, true)
  }
  function sessionCards(hosts) {
    for (const [id, button] of cards) {
      if (hosts.some((q) => key(q) === id)) continue
      cards.delete(id)
      button.remove()
    }
    for (const q of hosts) {
      const id = key(q)
      const { level, wave, team = [], mission } = q.pulse
      let button = cards.get(id)
      if (!button) {
        button = document.createElement('button')
        button.type = 'button'
        button.dataset.mission = mission
        button.onclick = () => select(id)
        button.append(
          document.createElement('b'),
          document.createElement('small'),
          document.createElement('span'),
        )
        cards.set(id, button)
        $('z-sessions').append(button)
      }
      button.setAttribute('aria-pressed', String(selection === id))
      const [name, info, count] = button.children
      name.textContent = (q.current ? 'Tu partida · ' : '') + q.name
      info.textContent = mapName(q.pulse.map) + ' · ' + niveles[level - 1].name + ' · Horda ' + wave + '/5'
      count.textContent = Math.max(1, team.length) + '/8'
    }
  }
  function refresh(s, force = false) {
    if (state.mode !== 'brote') return
    const hosts = sessions(s)
    // Only auto-select until an invitation first arrives. Keep the key of a
    // departed host so a stale click never joins the next row or starts a game.
    if (!selection && hosts.length) selection = key(hosts[0])
    const selected = hosts.find((q) => key(q) === selection)
    const creating = !selection || selection === 'new'
    const missing = !creating && !selected
    const showLobby = hosts.length > 0 || missing
    const tag = JSON.stringify([
      state.uid,
      level,
      mapId,
      selection,
      live(s),
      hosts.map((q) => [key(q), q.name, q.pulse.map, q.pulse.wave, q.pulse.level, q.pulse.team?.length]),
    ])
    if (selected) {
      const { team = [], wave } = selected.pulse
      const rows = team.length ? team : [[selected.uid, 0, 0, 0]]
      set('z-players', rows.length === 1 ? '1 jugador' : rows.length + ' jugadores')
      set('z-wave-label', 'Bajas · Horda ' + wave)
      roster(rows)
    }
    if (tag === stamp && !force) return
    stamp = tag
    const preview = selected ? selected.pulse.map || 'capital' : mapId
    if (cover !== preview) {
      cover = preview
      poster(document.querySelector('#brote canvas'), preview === 'lanus')
      set('z-place', preview === 'lanus' ? 'Lanús' : 'Buenos Aires')
    }
    for (const b of maps) b.setAttribute('aria-pressed', String(b.dataset.zmap === mapId))
    $('z-food').hidden = mapId === 'lanus'
    set('z-route', advanced ? 'Campaña · Etapa 2' : 'Partida libre')
    set(
      'z-map-note',
      advanced
        ? 'Desbloqueaste Lanús. Podés volver a jugar en cualquiera de los dos mapas.'
        : mapId === 'lanus'
          ? 'Partida libre en Lanús. Podés jugar acá sin haber completado Capital.'
          : 'Superá las cinco hordas para seguir en Lanús o elegí Lanús ahora en partida libre.',
    )
    $('z-lobby').hidden = !showLobby
    $('z-settings').hidden = !creating
    $('z-roster').hidden = !selected
    $('z-create').setAttribute('aria-pressed', String(creating))
    $('z-start').disabled = missing
    sessionCards(hosts)
    set(
      'z-warning',
      missing
        ? 'La partida seleccionada terminó. Elegí otra o creá una nueva.'
        : live(s) && !selected?.current
          ? s.leader
            ? 'Vas a salir de tu partida actual.'
            : 'Si cambiás de partida, termina la ronda de tu equipo.'
          : '',
    )
    const lvl = niveles[level - 1]
    for (const b of btns) {
      b.setAttribute('aria-pressed', String(+b.dataset.level === level))
      b.disabled = !creating
    }
    set('z-info', '3 vidas por jugador')
    set(
      'z-desc',
      level === 5
        ? 'Casi imposible. Corren más rápido que vos. ' + lvl.hp + ' impactos al cuerpo como mínimo.'
        : 'De ' +
            plan(level, 1) +
            ' a ' +
            plan(level, 5) +
            ' zombis por horda en solitario. Al menos ' +
            lvl.hp +
            ' impactos al cuerpo.',
    )
    set('z-room', live(s) ? 'Salir al paseo' : state.uid ? 'Invitar amigos · N' : 'Jugar con amigos · N')
    set(
      'z-start',
      missing
        ? 'Partida finalizada'
        : creating
          ? 'Empezar partida'
          : selected.current
            ? 'Continuar'
            : 'Unirme a la horda',
    )
  }
  $('z-create').onclick = () => select('new')
  for (const b of maps)
    b.onclick = () => {
      mapId = b.dataset.zmap
      select('new')
    }
  btns.forEach(
    (b) =>
      (b.onclick = () => {
        level = +b.dataset.level
        select('new')
      }),
  )
  $('z-enter').onclick = open
  $('z-room').onclick = () => {
    if (live(current)) {
      menu()
      exit()
      return
    }
    state.requestZ = true
    menu('amigos')
  }
  $('salirSala').insertAdjacentHTML('beforebegin', '<button type="button" id="z-return">Modo zombis</button>')
  $('z-return').onclick = () => {
    menu()
    open()
  }
  $('z-start').onclick = () => {
    if (!selection || selection === 'new') return start(level, null, mapId)
    const selected = sessions(current).find((q) => key(q) === selection)
    if (!selected) return refresh(current, true)
    if (selected.current) return menu()
    start(selected.pulse.level, selected, selected.pulse.map || 'capital')
  }
  $('z-leave').onclick = exit
  $('z-retry').onclick = () => {
    retry = true
    try {
      open()
    } finally {
      retry = false
    }
  }
  $('z-next').onclick = () => {
    if (!$('z-next').hidden && !$('z-result').hidden) nextMap?.()
  }
  $('controls')
    .querySelector('dl')
    .insertAdjacentHTML('afterbegin', '<div><dt>Modo zombis</dt><dd><kbd>Z</kbd></dd></div>')
  let inviting
  return {
    open(s) {
      advanced = unlocked()
      mapId = (retry || live(s)) && s.map ? s.map : advanced ? 'lanus' : 'capital'
      current = s
      if (s.mission) level = s.level
      selection = retry && !s.leader ? 'new' : ''
      menu('brote')
      refresh(s, true)
      $('z-sessions').scrollTop = 0
    },
    refresh,
    invite(q) {
      const available = Array.isArray(q) ? q.length > 0 : !!q
      if (available !== inviting) {
        inviting = available
        $('z-enter').querySelector('span').textContent = available ? 'Unirme a Zombis' : 'Zombis'
      }
    },
    show() {
      $('hud').toggleAttribute('data-z', true)
      $('z-hud').hidden = false
      $('z-result').hidden = true
      nextScores = 0
      markTime = 0
    },
    hide() {
      for (const key of ['data-z', 'data-out', 'data-finished', 'data-zcar', 'data-wreck'])
        $('hud').removeAttribute(key)
      $('z-hud').hidden = true
    },
    mark(head, kill) {
      markTime = 0.72
      set('z-mark', head ? 'A la cabeza' : kill ? 'Eliminado' : 'Impacto')
      $('z-mark').style.color = head ? '#ffc482' : 'white'
    },
    update(s, actors, p, dt) {
      const end = !live(s)
      const level = niveles[s.level - 1].name
      $('hud').toggleAttribute('data-out', s.out)
      $('hud').toggleAttribute('data-finished', end)
      const car = s.carHP != null && !s.out && !end
      $('hud').toggleAttribute('data-zcar', car && !p.roof)
      $('hud').toggleAttribute('data-wreck', car && s.carHP === 0)
      $('z-car').hidden = !car
      if (car) {
        const meter = $('z-car')
        set('z-health', s.carHP + '%')
        set('z-crushed',p.roof ? (p.roof.bus ? 'Techo del colectivo' : 'Techo del auto') : s.crushed + ' ' + (s.crushed === 1 ? 'atropellado' : 'atropellados'))
        meter.style.setProperty('--hp', s.carHP + '%')
        meter.style.setProperty('--paint', s.carHP > 55 ? '#b6e6bb' : s.carHP > 25 ? '#ffbb6d' : '#ff6550')
        meter.classList.toggle('struck', s.carHit > 0.48)
      }
      $('z-result').hidden = !end
      set('z-location', mapName(s.map))
      set('z-round', 'Horda ' + s.wave + ' / 5')
      set('z-num', s.stage === 'fight' ? s.remaining + ' en pie' : level)
      set('z-bites', 3 - s.bites + ' / 3 vidas')
      $('z-alert').classList.toggle('healed', s.recovered > 0 && !s.out)
      $('z-alert').classList.toggle('rescuing', !!(s.progress || s.rescue))
      $('z-alert').style.setProperty('--aid', s.progress + '%')
      let bosses = 0
      for (const o of actors) if (!o.dead && o.kind === 3) bosses++
      set(
        'z-trapito',
        bosses && s.stage === 'fight'
          ? (bosses === 1 ? '1 trapito' : bosses + ' trapitos') + ' en la horda'
          : '',
      )
      lives.forEach((o, i) => o.classList.toggle('used', i < s.bites))
      set(
        'z-mates',
        s.team.length > 1
          ? s.team.filter((row) => row[1] < 3).length + ' de ' + s.team.length + ' en juego'
          : '',
      )
      const now = performance.now()
      if (now >= nextScores) {
        nextScores = now + 120
        $('z-live').hidden = !s.team.length || end
        scores(s.team)
      }
      markTime -= dt
      $('z-mark').style.opacity = String(Math.min(1, Math.max(0, markTime * 4)))
      set(
        'z-alert',
        end
          ? ''
          : s.progress || s.rescue
            ? (s.out ? 'Te están reanimando' : 'Reanimando · Quedate cerca') + ' · ' + s.progress + ' %'
            : s.out
              ? 'Esperando ayuda · Viendo a ' + (s.spectator || 'tu equipo')
              : car && s.carHP === 0
                ? '¡Motor destruido! Salí y corré'
                : s.messageTime > 0
                  ? s.message
                  : car && s.carHit > 0 && s.carHP <= 25
                    ? (p.roof ? '¡Saltá antes de que se rompa!' : '¡El auto no aguanta más!')
                    : car && s.carHit > 0 && Math.abs(p.shared?.car?.speed ?? p.speed) < 4
                      ? (p.roof?.bus ? '¡Están atacando el colectivo!' : '¡Están atacando el auto!')
                      : s.stage === 'count'
                        ? (s.wave === 1 ? 'Primera horda' : 'Siguiente horda') +
                          ' en ' +
                          Math.ceil(s.timer) +
                          ' s'
                        : '',
      )
      if (end) {
        const capitalWon = s.stage === 'won' && s.map !== 'lanus'
        const canContinue = capitalWon && !s.leader
        $('z-next').hidden = !canContinue
        set('z-retry', capitalWon && s.leader ? 'Ver partidas' : 'Jugar de nuevo')
        set(
          'z-route-result',
          capitalWon
            ? s.leader
              ? 'Esperá a que el anfitrión continúe en Lanús o elegí otra partida.'
              : 'Desbloqueaste Estación Lanús para la campaña.'
            : '',
        )
        set('z-label', mapName(s.map) + ' · ' + level + ' · Horda ' + s.wave + ' de 5')
        set(
          'z-summary',
          s.stage === 'won'
            ? s.map === 'lanus'
              ? 'Estación a salvo'
              : 'Ciudad a salvo'
            : s.team.length > 1
              ? 'Cayó el equipo'
              : 'Te mordieron tres veces',
        )
        set('z-stats', s.kills + ' eliminados · ' + s.heads + ' a la cabeza · ' + s.crushed + ' en auto')
      }
      const flags = new Set()
      if (!end && !s.out) {
        let nearest = Infinity,
          angle = 0
        for (const o of actors) {
          if (o.dead) continue
          const x = o.x - p.x,
            z = o.z - p.z,
            d = x * x + z * z
          const a = Math.atan2(
            Math.sin(p.a + (p.look || 0) - Math.atan2(x, z)),
            Math.cos(p.a + (p.look || 0) - Math.atan2(x, z)),
          )
          if (Math.abs(a) < 0.81) continue
          const j = (Math.round((a * 4) / Math.PI) + 8) % 8
          if (d < 48) flags.add(j)
          if (d < nearest) {
            nearest = d
            angle = j
          }
        }
        if (!flags.size && nearest !== Infinity && s.remaining < 5) flags.add(angle)
      }
      arrows.forEach((o, i) => {
        o.hidden = !flags.has(i)
        if (!o.hidden) o.style.transform = 'rotate(' + i * 45 + 'deg) translateY(-16vmin)'
      })
    },
  }
}
