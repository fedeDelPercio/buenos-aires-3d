import { aplicarDesgaste, recientes } from './desgaste.js'
import { bajasRecientes, aplicarBajas } from './reaccion.js'
import { ciudadCompartida } from './sincronia.js'
import { camera } from './engine.js'
import { marcasEquipo } from './marcasEquipo.js'
import { invitados } from './invitados.js'
import { updatePose } from './movimientoRemoto.js'
import { conectar, randomKey } from './red.js'
import { mount } from './autos.js'
import { collide } from './city.js'
import { vehicles, bodyGap } from './mobility.js'
import { $ } from './ui.js'

const palette = ['#4aedcd', '#ffbb98', '#b297ff', '#ff92cb', '#71caff', '#e4ff79', '#f79c9c', '#fed45a']
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const canMeet = (q) =>
  q?.space === 'calle' && q.y < 3.4 && !q.seated && !q.exchange && Math.abs(q.speed) < 1.3
const seatsOf = (q) =>
  q.bus ? [0, 1, 2, 3, 4, 5, 6, 7] : q.car?.rider || q.car?.reserved ? [1, 2] : [0, 1, 2]
const seatLabel = (n) => ['Adelante', 'Atrás a la derecha', 'Atrás a la izquierda'][n]
function offset(o, seat, peers = []) {
  const atBack = seat === 1 || seat === 2
  for (const side of seat === 2 ? [1, -1] : [-1, 1])
    for (const forward of atBack ? [-1, -2, 0, -3, 1, 2, 3] : [0, 1, -1, 2, -2, 3, -3]) {
      const [x, z] = mount(o, (o.bus ? 2.01 : o.drive || o.id != null ? 1.69 : 1.45) * side, forward)
      const [X, Z] = collide(x, z, 0.35)
      if (
        Math.hypot(x - X, z - Z) < 0.2 &&
        !peers.some((q) => !q.seated && Math.hypot(q.x - X, q.z - Z) < 0.78) &&
        !vehicles.some((v) => Math.abs(v.x - X) < 10 && bodyGap(v, X, Z) < 0.34)
      )
        return [X, Z]
    }
  return collide(...mount(o, 2.5, 0), 0.4)
}
function panel() {
  $('#amigos').innerHTML = `
 <div id="modoLocal" hidden>El archivo descargado se juega sin conexión. Para compartir una sala abrí la edición en línea.<p><a href="https://buenos-aires-3d-dun.vercel.app/" target="_blank" rel="noopener">Abrir BAGAME en línea ↗</a></p></div>
 <div id="enRed">
 <label for="apodo">Tu nombre en el juego</label>
 <div class="roomRow"><input id="apodo" maxlength="18" autocomplete="off" autocapitalize="words" spellcheck="false"><button id="crearSala" class="primary">Crear sala</button></div>
 <form id="invitar">
 <label for="enlace">¿Ya te invitaron?</label>
 <div class="roomRow"><input id="enlace" placeholder="Pegá el enlace o código de sala" maxlength="250" autocomplete="off" spellcheck="false"><button>Unirme</button></div>
 <p>Hasta ocho personas por sala. Compartí el enlace solo con quienes quieras invitar.</p></form>
 <div hidden id="reunion"><label for="linkSala">Enlace de invitación</label>
 <div class="roomRow"><input id="linkSala" readonly><button id="copiar" class="primary">Copiar enlace</button></div>
 <div id="socios"></div>
 <div id="historial" aria-label="Mensajes anteriores"></div>
 <form id="decir" class="roomRow"><input id="mensaje" autocomplete="off" maxlength="120" placeholder="Escribí al grupo…" aria-label="Mensaje al grupo"><button>Enviar</button></form>
 <p>Y abre el chat. En cada auto entran cuatro personas. Con el auto detenido, acercate a una puerta y tocá E para subir o bajar. Con T podés seguir el clima del anfitrión o elegir el tuyo.</p>
 <button id="salirSala">Salir de la sala</button></div>
 <small id="conexion" role="status"></small></div>`
  $('#hud').insertAdjacentHTML(
    'beforeend',
    '<div id="etiquetas"></div><div id="grupo" hidden></div><div id="mensajes" aria-live="polite"></div>',
  )
}
export function multijugador({ state, p, toast, menu, fiesta, go, unlockAudio }) {
  panel()
  const city = ciudadCompartida(p)
  const rig = invitados({ p, state }),
    targets = new Map(),
    smooth = new Map(),
    markers = marcasEquipo($('#etiquetas'), camera)
  const name = $('#apodo'),
    people = $('#socios'),
    messages = $('#mensajes'),
    status = $('#conexion')
  const tagColor = (uid) =>
    palette[
      Math.max(
        0,
        roster.findIndex((q) => q.uid === uid),
      )
    ]
  let copiedUntil = 0
  const tell = (s) => {
    if (status.textContent !== s) status.textContent = s
  }
  const avatar = 1 + Math.floor(Math.random() * 15)
  name.value = 'Porteño ' + Math.floor(100 + Math.random() * 900)
  try {
    name.value = localStorage.getItem('baires-nombre') || name.value
  } catch {}
  name.onchange = () => {
    name.value = name.value.trim() || 'Visitante'
    try {
      localStorage.setItem('baires-nombre', name.value)
    } catch {}
  }
  let lastSeat = 0,
    channel,
    room = '',
    roster = [],
    stride = 0,
    party,
    lastParty,
    say,
    host = false,
    visible = '',
    joined = 0,
    lastSync = 0
  const offline = location.protocol === 'file:'
  $('#enRed').hidden = offline
  $('#modoLocal').hidden = !offline
  const hash = () => new URLSearchParams(location.hash.slice(1)).get('sala')
  function log(msg, color = '#ffe187') {
    const line = document.createElement('div')
    line.textContent = msg
    line.style.color = color
    messages.append(line)
    const history = $('#historial')
    history.append(line.cloneNode(true))
    if (history.children.length > 16) history.firstChild.remove()
    history.scrollTop = history.scrollHeight
    if (messages.children.length > 4) messages.firstChild.remove()
    setTimeout(() => line.remove(), 6500)
  }
  function redraw() {
    const key = roster
      .map((q) => q.uid + q.name + q.space + canMeet(q) + q.rideId + q.seat + q.drive + q.car?.reserved)
      .join()
    if (visible === key) return
    visible = key
    people.replaceChildren()
    for (const q of roster) {
      const li = document.createElement('div'),
        dot = document.createElement('i'),
        label = document.createElement('b')
      dot.style.background = tagColor(q.uid)
      label.textContent = q.name + (q.uid === state.uid ? ' (vos)' : '')
      const desc = document.createElement('small')
      desc.textContent =
        q.space === 'calle'
          ? 'Ciudad'
          : q.space.startsWith('local-')
            ? q.space.slice(6).split('-')[0]
            : 'Subte B'
      if (q.drive && !q.bus)
        desc.textContent =
          'Auto · ' + (1 + roster.filter((v) => v.rideId === q.uid).length + (q.car?.rider ? 1 : 0)) + '/4'
      if (q.rideId)
        desc.textContent = roster.find((d) => d.uid === q.rideId)?.bus ? 'Colectivo' : seatLabel(q.seat)
      if (roster[0] === q) desc.textContent += ' · Anfitrión'
      li.append(dot, label, desc)
      if (q.uid !== state.uid && canMeet(q)) {
        const meet = document.createElement('button')
        meet.textContent = 'Ir con ' + q.name
        meet.onclick = () => {
          const other = targets.get(q.uid)
          if (!canMeet(other)) return tell('Esperá a que se detenga en la calle.')
          go(0)
          const [x, z] = offset(other, undefined, p.friends)
          Object.assign(p, { x, z, pitch: -0.12, a: Math.atan2(other.x - x, other.z - z) })
          toast('Con ' + other.name)
        }
        li.append(meet)
      }
      people.append(li)
    }
  }
  function setRoom(next) {
    room = next
    $('#invitar').hidden = $('#crearSala').hidden = !!room
    $('#reunion').hidden = !room
    $('#grupo').hidden = !room
    $('#online').classList.toggle('enSala', !!room)
    if (!offline) {
      history.replaceState(null, '', location.pathname + location.search + (room ? '#sala=' + room : ''))
      const params = new URLSearchParams(location.search)
      const options = []
      if (params.has('liviano')) options.push('liviano')
      if (params.has('zombis') || state.requestZ || $('#hud').hasAttribute('data-z')) options.push('zombis')
      else if (params.has('fps') || $('#hud').hasAttribute('data-pulso')) options.push('fps')
      const query = options.length ? '?' + options.join('&') : ''
      $('#linkSala').value = location.origin + location.pathname + query + '#sala=' + room
    }
  }
  function unride() {
    if (!p.shared) return
    const car = p.shared.car
    const [x, z] = car ? offset(car, p.shared.bus ? undefined : p.shared.seat, p.friends) : [p.x, p.z]
    Object.assign(p, { shared: null, x, z, y: 1.715, speed: 0, look: 0, pitch: -0.08 })
  }
  function reset() {
    unride()
    rig.clear()
    city.clear()
    markers.clear()
    targets.clear()
    smooth.clear()
    p.friends = []
    p.mapFriends = []
    state.uid = ''
    state.pulse = null
    state.guest = false
    state.personalSky = state.personalHour = false
    state.partyAt = null
    state.train = state.theater = state.peerShow = state.peerTrain = null
    host = false
    visible = ''
    roster = []
    people.replaceChildren()
    messages.replaceChildren()
    $('#historial').replaceChildren()
    party = lastParty = say = null
  }
  function leave() {
    channel?.close()
    channel = null
    reset()
    setRoom('')
    tell('Estás jugando en solitario.')
  }
  function receive(msg) {
    if (msg.error) {
      if (msg.error === 'vehicle') {
        if (p.drive) go(0)
        toast('Otro jugador ya maneja ese vehículo')
        return
      }
      leave()
      const why =
        msg.error === 'full' ? 'Sala completa · Probá con otra sala.' : 'No pudimos entrar a esa sala.'
      tell(why)
      toast(why)
      return
    }
    if (!room || !msg.players) return
    lastSync = Date.now()
    const first = !state.uid
    state.uid = msg.uid
    roster = msg.players
    const leader = roster[0],
      me = roster.find((q) => q.uid === msg.uid)
    if (!leader || !me) return
    if (!host && leader.uid === state.uid) city.clear()
    host = leader.uid === state.uid
    if (!host) city.apply(msg.city, leader.uid)
    state.guest = !host
    if (first || host) state.personalSky = state.personalHour = false
    if (!host) {
      // Traffic lights stay synchronized even with local weather.
      state.cycle = leader.cycle
      if (!state.personalHour) state.hour = leader.hour
      if (!state.personalSky) {
        state.live = false
        state.status = ''
        state.sky = leader.sky
        state.rain = leader.rain
        state.clouds = leader.clouds
      }
    }
    if (first) {
      log('Entraste a la sala · N para invitar')
      if (
        !host &&
        !p.drive &&
        !p.ride &&
        !p.indoors &&
        !p.transit &&
        distance(p, leader) < 0.6 &&
        canMeet(leader)
      ) {
        const [x, z] = offset(leader)
        Object.assign(p, { x, z, pitch: -0.08, a: Math.atan2(leader.x - x, leader.z - z) })
      }
    }
    if (p.shared) {
      if (me.rideId === p.shared.uid) {
        lastSeat = 0
        if (p.shared.seat !== me.seat) {
          p.shared.seat = me.seat
          if (!p.shared.bus) toast('Asiento libre · ' + seatLabel(me.seat))
        }
      } else if (++lastSeat > 7 && performance.now() - joined > 1350) {
        unride()
        toast('El asiento ya no está disponible')
      }
    }
    const group = $('#grupo'), count = roster.length + '/8 · N'
    if (group.textContent !== count) group.textContent = count
    if (performance.now() > copiedUntil) tell('En línea · ' + roster.length + ' de 8')
    for (const q of roster) {
      const old = targets.get(q.uid)?.say
      if (q.uid !== msg.uid && q.say && q.say.id !== old?.id && msg.now - q.say.stamp < 5900)
        log(q.name + ' · ' + q.say.text, tagColor(q.uid))
      if (q.uid === msg.uid) {
        if (q.say?.id === say?.id) say = null
        continue
      }
      if (!targets.has(q.uid) && !first) log(q.name + ' se sumó')
      if (q.falls?.length) aplicarBajas(q.falls)
      if (q.wear) aplicarDesgaste(q.wear, q.pulse?.z ? q.pulse.mission : '')
      q.color = tagColor(q.uid)
      targets.set(q.uid, q)
    }
    for (const [uid, q] of targets)
      if (!roster.some((v) => v.uid === uid)) {
        log(q.name + ' salió de la sala')
        targets.delete(uid)
      }
    const i = roster.indexOf(me)
    const elders = roster.slice(0, i).filter((q) => q.space === me.space)
    state.peerShow = elders.find((q) => q.theater)?.theater
    state.peerTrain = elders.find(
      (q) =>
        q.train?.dir === me.train?.dir && q.train && ['platform', 'train', 'moving'].includes(q.train.phase),
    )?.train
    const incoming = msg.party
    if (incoming && incoming.id !== lastParty && (!party || party.id === incoming.id)) {
      if (incoming.uid !== state.uid) {
        if (incoming.active) fiesta.start((msg.now - incoming.stamp) * 0.001 - 10.6)
        else fiesta.end()
      }
      lastParty = incoming.id
      party = null
      state.partyAt = incoming.active ? performance.now() - (msg.now - incoming.stamp) : null
    }
    redraw()
  }
  function send() {
    const q = rig.snapshot(stride)
    if (q.car && state.taxiReserved) q.car.reserved = true
    Object.assign(q, {
      train: state.train,
      pulse: state.pulse,
      roofId: p.roof?.netId,
      wear: recientes(),
      theater: state.theater,
      name: name.value,
      avatar,
      rideId: p.shared?.uid || '',
      anySeat: !!p.shared,
      falls: bajasRecientes(),
      space: state.space || 'calle',
      flag: !!state.bandera,
      hour: state.hour,
      rain: state.rain,
      sky: state.sky,
      clouds: state.live ? state.clouds : 0,
      cycle: state.cycle,
    })
    return { q, say, party, city: host && roster.length > 1 ? city.pack() : undefined, seenCity: city.seq }
  }
  function join(code) {
    if (offline) return
    if (!/^[a-f0-9]{24}$/.test(code)) return tell('Pegá el enlace de invitación completo o su código.')
    if (room) leave()
    setRoom(code)
    tell('Conectando…')
    $('#grupo').textContent = 'Conectando…'
    lastSync = Date.now()
    if (fiesta.active) celebrate()
    channel = conectar(code, send, receive, (s) => {
      tell(s)
      $('#grupo').textContent = s
    })
  }
  function celebrate() {
    state.partyAt = null
    if (room) party = { id: randomKey().slice(0, 14), active: fiesta.active }
  }
  $('#crearSala').onclick = () => {
    unlockAudio()
    join(randomKey())
  }
  $('#invitar').onsubmit = (e) => {
    e.preventDefault()
    unlockAudio()
    join($('#enlace').value.trim().split('sala=').pop().split('&')[0].toLowerCase())
  }
  $('#salirSala').onclick = () => {
    leave()
    menu()
    toast('Saliste de la sala')
  }
  $('#copiar').onclick = async () => {
    copiedUntil = performance.now() + 3750
    try {
      await navigator.clipboard.writeText($('#linkSala').value)
      tell('Enlace copiado. Mandáselo a tus amigos.')
    } catch {
      $('#linkSala').select()
      tell('Copiá el enlace seleccionado con Ctrl + C.')
    }
  }
  $('#decir').onsubmit = (e) => {
    e.preventDefault()
    const text = $('#mensaje').value.trim()
    if (!text || !room) return
    say = { id: randomKey().slice(0, 14), text }
    log('Vos · ' + text)
    $('#mensaje').value = ''
    menu()
  }
  window.addEventListener('pagehide', () => {
    channel?.close()
    channel = null
    reset()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && room) join(room)
  })
  window.addEventListener('hashchange', () => {
    if (hash()) join(hash())
    else if (room) leave()
  })
  if (hash()) join(hash())

  function rideOption() {
    if (!room || p.drive || p.indoors || p.transit || p.change || p.ride || p.shared) return
    let choice
    for (const q of smooth.values()) {
      const d = distance(p, q)
      if (
        !q.drive ||
        !q.car ||
        q.exchange ||
        ((q.pulse?.z || state.pulse?.z) &&
          (!q.pulse?.z ||
            !state.pulse?.z ||
            q.bus ||
            q.pulse.out ||
            state.pulse.out ||
            q.pulse.mission !== state.pulse.mission)) ||
        Math.abs(q.speed) > 1.25 ||
        d > (q.bus ? 7.1 : 3.85) ||
        d >= (choice?.d ?? 1000)
      )
        continue
      const seats = seatsOf(q).filter((n) => !roster.some((v) => v.rideId === q.uid && v.seat === n))
      if (!q.bus) {
        // Choose the nearest free door, even when a second passenger boards
        // before the other clients have received the same room snapshot.
        const cost = (n) => {
          const [x, z] = mount(q, n === 2 ? 0.95 : -0.95, n === 0 ? 0.07 : -1.105)
          return Math.hypot(p.x - x, p.z - z)
        }
        seats.sort((a, b) => cost(a) - cost(b))
      }
      choice = { q, d, seat: seats[0], free: seats.length }
    }
    return choice
  }
  function prompt() {
    if (p.shared) return Math.abs(p.shared.car?.speed || 0) <= 1.25 ? 'Bajar del vehículo' : ''
    const near = rideOption()
    if (!near) return ''
    if (!near.free) return near.q.bus ? 'Colectivo completo' : 'Auto completo · 4/4'
    return 'Viajar con ' + near.q.name + (near.q.bus ? '' : ' · ' + (4 - near.free) + '/4')
  }
  function use() {
    if (p.shared) {
      if (Math.abs(p.shared.car?.speed || 0) > 1.25) toast('Esperá a que frene para bajar')
      else unride()
      return true
    }
    const near = rideOption()
    if (!near) return false
    if (!near.free) {
      toast('Esperá a que quede un asiento libre')
      return true
    }
    const { q, seat } = near
    joined = performance.now()
    lastSeat = 0
    p.shared = { uid: q.uid, seat }
    p.pitch = -0.095
    p.look = 0
    rig.passenger(q, seat)
    toast((q.bus ? 'De acompañante' : seatLabel(seat)) + ' · E para bajar al frenar')
    return true
  }
  function tick(dt, walk) {
    if (!room) return
    stride = walk
    city.tick()
    if (lastSync && Date.now() - lastSync > 45000 && targets.size) targets.clear()
    for (const [uid, q] of targets) {
      if (q.space !== state.space) continue
      let v = smooth.get(uid)
      if (!v) {
        v = { ...q }
        smooth.set(uid, v)
      }
      updatePose(v, q, dt)
    }
    for (const uid of smooth.keys())
      if (targets.get(uid)?.space !== state.space) {
        smooth.delete(uid)
      }
    if (p.shared && !smooth.get(p.shared.uid)?.drive && performance.now() - joined > 1150) {
      unride()
      toast('Terminó el viaje compartido')
    }
    const peers = [...smooth.values()]
    p.friends = peers
    // The street renderer only sees players sharing its space. The map also
    // needs the last known doorway or station for the others in the room.
    p.mapFriends = Array.from(targets.values(), (q) => smooth.get(q.uid) || q)
    rig.update(peers)
  }
  function labels() {
    if (room && !state.mode) markers.draw(p, state)
  }
  return {
    tick,
    labels,
    use,
    prompt,
    celebrate,
    unride,
    leave,
    join,
    get active() {
      return !!room
    },
    get status() {
      return {
        room,
        host,
        uid: state.uid,
        roster,
        cityStamp: city.seq,
        transport: channel?.transport,
        lag: channel?.lag,
      }
    },
  }
}
