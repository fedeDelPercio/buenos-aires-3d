import { T, PI, TAU, clamp, scene } from './engine.js'
import {
  press,
  model,
  group,
  rod,
  ball,
  sign,
  shadow,
  lens,
  steel,
  ink,
  amber,
  red,
  white,
} from './utileria.js'
import { paseo, guitar, trick, coffee, party, delivery } from './artistas.js'
import { eventCar } from './rodados.js'
import { walkers, vehicles, routes, bodyGap, overlap, local, waitCar, ease } from './mobility.js'
import { crossingPeople } from './traffic.js'
import { mount, lengthOf } from './autos.js'
import { horn, thump } from './audio.js'
import { ambience, hush, say } from './ambiente.js'
import { collide } from './city.js'
import { barrios } from './extension.js'
import { baseLanus } from './lanusPlano.js'

// The first cart is also a daytime street event in free roam.
const cafeCorrientes = [-259, 9.45]
export const cafesBrote = () => [
  ['Teatros de Corrientes', ...cafeCorrientes],
  ['Jardín BA', 13, -68],
  ['Al lado de Güerrín', -384, 9.5],
  ...barrios.map(({ name, x, z }) => [name, x - 3.6, z + 6]),
]

// La agenda alimenta tanto el menú como los encuentros espontáneos.
// Conservamos la escena y el gesto de señalar para la próxima revisión.
const turistaActiva = false
export const agenda = [
  ['julio', 'Julio y el móvil', 'A 10 m de Güerrín', -412.05, 10.24, -1.9, -3.53],
  ['parada', 'El inspector', 'Metrobús Obelisco Sur', -4.16, 175.66, -0.53, -3.79],
  ['trapito', 'El trapito', 'Corrientes y Libertad', -168, 1.55, -1.02, 4.79],
  ['limpia', 'El limpiavidrios', 'Semáforo de Talcahuano', -335, 1.48, 3.61, 3.78],
  ['medias', 'Tres pares por uno', 'Plaza de la República', -8, -31, -0.6, -4.15],
  ['taxi', '¡Poné el guiño!', 'Avenida Corrientes', -147, -9.29, 3.41, -2.42],
  ['bondi', '¡Pará, chofer!', 'Metrobús Norte', 2.36, -185.1, 3.34, 3.95],
  ['cruce', 'Por mitad de cuadra', 'Corrientes y Cerrito', -112, 5.6, -5.62, -1.63],
  ['moto', 'Dos grandes de muzza', 'Pizzería Güerrín', -398, 6, 2.95, 2.89],
  ...(turistaActiva ? [['turista', '¿Dónde está el Obelisco?', 'Jardín BA', 5, -61, -1, -4]] : []),
  ['cafe', 'Café al paso', 'Calle de los teatros', ...cafeCorrientes, -1.33, -3.34],
  ['foto', 'Los quince de Luz', 'Foto en el Obelisco', -5, -73, -4.1, -5.27],
  ['same', 'Paso a la ambulancia', 'Emergencia en la avenida', 0, 0, 0, 0],
  ['malabares', 'El Relámpago', 'Semáforo de Libertad', -201, 4.84, -4.87, 0.1],
  ['perros', 'Paseo en manada', 'Plaza de la República', 12, -38, 3.62, -5.03],
  ['pelea', 'La discusión', 'Marquesinas de Corrientes', -282, 9.18, 0.1, -3.52],
  ['fiat', 'Bajos en el 147', 'Música en la avenida', 0, 0, 0, 0],
  ['ayuda', '¿Nos das una mano?', 'Un auto sin batería', -218, 1.46, -4.25, 1.75],
  ['musico', 'Guitarra a la gorra', 'Obelisco y Corrientes', 11, -30, 0.63, -4.27],
  ['agua', '¿Me da agua?', 'Plaza de la República', -5.5, -43, 0.4, -3.16],
  ['aguante-lanu', '¡Aguante Lanú!', 'Lanús · Frente a la estación', -56.3, baseLanus - 29, -2.5, -1.75],
  ['alto-guiso', 'Por quince pesos', 'Lanús · Dársenas de la estación', -49.2, baseLanus + 55, -2.55, -1.57],
]
const film = [],
  sites = [],
  outbreakCarts = [],
  mobile = {},
  loops = {},
  distance = (p, x, z) => Math.hypot(p.x - x, p.z - z)
let focus = '',
  prompt = null,
  time = 0,
  previousCar,
  parkedHere,
  drivenMeters = 0,
  stopped = 0,
  lastStop = -50,
  park,
  clean,
  lastRoadRage = -30
const south = PI,
  east = PI / 2
let gesture
const pizzaCrew = []
// Stable per encounter, even when a different set is active on each client.
// Keep the original 500-549 block and leave the footpath IDs untouched.
const streetCast = ['medias', 'cafe', 'cruce', 'pelea', 'musico', 'malabares']
const extraCast = ['julio', 'parada', 'trapito', 'limpia', 'bondi', 'moto', 'foto', 'perros', 'ayuda', 'turista', 'agua','aguante-lanu','alto-guiso']
const interviews = ['julio', 'parada', 'agua','aguante-lanu','alto-guiso']
export function onGesture(fn) {
  gesture = fn
}

// Same local target used by the arm shader and the item in the player's view.
// Short lift on the way out keeps the wrist clear of the trays and thermoses.
function servingArm(o) {
  const reach = clamp(o.handoff || 0)
  const rise = 0.057 * Math.sin(PI * reach)
  const wrist = o.chef
    ? [-0.21, 1.247 + 0.081 * reach + rise, 0.305 + 0.271 * reach]
    : [-0.256, 1.187 + 0.114 * reach + rise, 0.244 + 0.314 * reach]
  o.right = wrist
  return wrist
}
export function handoffPoint(o) {
  const wrist = servingArm(o)
  const x = wrist[0] + (o.chef ? 0 : 0.056)
  const z = wrist[2] + (o.chef ? 0.024 : 0.04)
  const c = Math.cos(o.a),
    s = Math.sin(o.a)
  return [
    o.x + x * c + z * s,
    0.049 + (o.platform || 0) + wrist[1] + (o.chef ? -0.014 : 0),
    o.z + z * c - x * s,
  ]
}
class Stage {
  constructor(row) {
    const [key, name, zone, x, z, dx, dz] = row
    Object.assign(this, {
      key,
      name,
      x,
      z,
      dx,
      dz,
      actors: [],
      obstacles: [],
      root: group(scene, x, 0.049, z),
      elapsed: 0,
      near: 0,
      done: new Set(),
      active: false,
    })
    this.root.visible = false
    this.next = 0
    this.height = key === 'parada' || key === 'bondi' ? 0.389 : 0
    this.root.position.y += this.height
  }
  actor(id, x, z, a = PI, scale = 1, y = 0) {
    const stage = this
    const node = group(this.root, x, y, z, a)
    node.scale.setScalar(scale)
    const o = {
      id,
      staged: true,
      scale,
      node,
      platform: this.height + y,
      phase: 0,
      active: false,
      place(X, Z, A) {
        node.position.x = X
        node.position.z = Z
        if (A !== undefined) node.rotation.y = A
      },
      face(X, Z) {
        node.rotation.y = Math.atan2(X - node.position.x, Z - node.position.z)
      },
    }
    const slot = streetCast.indexOf(this.key), extra = extraCast.indexOf(this.key)
    if (slot !== -1 && !this.supplyCart) o.civilId = 500 + slot * 8 + this.actors.length
    if (extra !== -1) {
      o.civilId = 1500 + extra * 8 + (this === park || this === clean ? 4 : 0) + this.actors.length
      o.permanent = film.includes(this)
    }
    this.actors.push(o)
    return o
  }
  zone(x, z, radius) {
    const o = {
      x: this.x + x,
      z: this.z + z,
      a: 0,
      radius,
      staged: true,
      invisible: true,
      home: [this.x + x, this.z + z, 0],
    }
    this.obstacles.push(o)
    return o
  }
  sync(dt) {
    const r = this.root.rotation.y,
      c = Math.cos(r),
      s = Math.sin(r)
    for (const o of this.actors) {
      const q = o.node.position
      const x = this.x + c * q.x + s * q.z,
        z = this.z + c * q.z - s * q.x,
        a = r + o.node.rotation.y
      o.home = [x, z, a]
      o.node.visible = !o.absent && o.fallTime == null && !o.recover && !o.alarmed
      if (!o.node.visible) continue
      const step = dt ? Math.hypot(o.x - x, o.z - z) : 0
      o.walk = step < 0.29 && !o.seat ? clamp((step / (dt || 1)) * 0.74) : 0
      o.phase += step < 0.29 ? step * 4.6 : 0
      Object.assign(o, { x, z, a })
    }
  }
  start() {
    if (this.active) this.end()
    this.elapsed = this.near = 0
    this.lifetime = 31 + Math.random() * 46
    this.done.clear()
    if (!this.update) this.update = setup(this)
    for (const a of this.actors)
      if (a.civilId) {
        Object.assign(a, {
          down: null,
          flee: null,
          fallTime: null,
          fall: 0,
          alarmed: false,
          absent: false,
          recover: false,
          run: 0,
          walk: 0,
        })
      }
    this.interrupted = false
    for (const obstacle of this.obstacles) obstacle.absent = false
    this.reset?.()
    this.active = this.root.visible = true
    this.sync(0)
    for (const o of [...this.actors, ...this.obstacles]) {
      o.active = true
      o.fallTime = null
      o.fall = 0
      o.recover = false
      o.talk = 0
      walkers.push(o)
      if (o.road) crossingPeople.add(o)
    }
  }
  end() {
    if (!this.active) return
    this.active = this.root.visible = false
    this.next = time + 20 + Math.random() * 51
    for (const o of [...this.actors, ...this.obstacles]) {
      o.active = false
      crossingPeople.delete(o)
      const index = walkers.indexOf(o)
      if (index >= 0) walkers.splice(index, 1)
    }
    this.clear?.()
  }
  speak(who, id, after = 0) {
    if (this.near < after || this.done.has(id) || !who.active) return false
    if (say(who, id, this.player, time)) {
      this.done.add(id)
      return true
    }
    return false
  }
  // Let an early F queue a reply. The audio engine keeps talk positive
  // through the last syllable, including delayed playback on a cold cache.
  question(actor, after) {
    const started = this.speak(actor, this.key, after)
    return !started && this.done.has(this.key) && !actor.talk
  }
  action(text, handler, dist = 3, driving = false, at = this) {
    const gap = at === this ? this.d : distance(this.player, at.x, at.z)
    if (
      gap > dist ||
      !!this.player.drive !== driving ||
      this.player.change ||
      this.player.ride ||
      this.player.transit ||
      this.player.indoors
    )
      return
    if (!prompt || gap < prompt.dist) prompt = { text, run: handler, dist: gap, key: this.key }
  }
}
function setup(s) {
  const root = s.root
  switch (s.key) {
    case 'aguante-lanu':
    case 'alto-guiso': {
      const guiso=s.key==='alto-guiso'
      const hincha=s.actor(guiso?19:20,0,0,-0.84,1.013)
      const report=s.actor(6,-0.91,0.965,2.3)
      const operator=s.actor(8,0.52,1.77,-2.85,1.02)
      const animate=press(report,operator,false)
      hincha.voice=s.key
      const paty=guiso?group(hincha.node):null
      if(paty)model(paty,b=>{
        b.box(0,0.009,0,0.164,0.018,0.14,0xe9dac5,0.18)
        ball(b,0,0.026,0,0.071,0.017,0.055,0xbc7738)
        ball(b,0,0.044,0,0.07,0.012,0.056,0x4e3223)
        ball(b,0,0.059,0,0.069,0.022,0.054,0xdf9e54)
      })
      let spoken=0
      const right=[-0.27,1.1,0.15], left=[0.21,1.03,0.21]
      return (t)=>{
        const k=Math.max(0,hincha.interviewTime??-1)
        const up=hincha.interview?Math.sin(Math.min(1,k/(guiso?2.8:1.3))*PI):0
        right[0]=-0.28-0.11*up
        right[1]=1.07+0.41*up
        right[2]=0.19+0.22*up
        left[0]=0.198+0.05*up
        left[1]=1.06+0.21*up
        left[2]=0.22+0.14*up
        hincha.right=right
        hincha.left=left
        if(paty)paty.position.set(...left)
        animate(t,false,hincha.interview)
        if((hincha.spoken||0)>spoken){
          spoken=hincha.spoken
          s.notify?.(guiso?'«Con quince pesos me hago alto guiso»':'«¿Qué me importan a mí River o Boca? ¡Aguante Lanú!»')
        }
        if(!hincha.interview) s.action('Volver a escuchar',()=>hush(),3.25)
      }
    }
    case 'julio':
    case 'agua':
    case 'parada': {
      const g = walkers.find((o) => o.voice === s.key),
        isJ = s.key !== 'parada'
      s.lead = g
      const rep = s.actor(isJ ? 6 : 14, isJ ? 1.02 : 0.864, isJ ? -0.55 : -0.813, g.a - PI)
      const cam = s.actor(8, isJ ? 0.42 : 1.39, isJ ? -2.43 : -2.04, isJ ? -0.056 : -0.511, 1.055)
      if (s.key === 'agua') cam.place(1.34, -1.68, -0.56)
      const animate = press(rep, cam, isJ)
      if (s.key !== 'agua') return (t) => animate(t, g.asking, g.interview)
      // Let the reporter get a word in. Gesture on the question and drop
      // the hand on the punchline, timed from Web Audio rather than frame rate.
      const hand = [-0.29, 0.91, 0.14]
      const beat = (at, center, width) => Math.exp(-(((at - center) / width) ** 2))
      return (t) => {
        const at = g.interviewTime ?? -1
        animate(t, at > 6.1 && at < 6.68, g.interview)
        if (at < 0) { g.right = null; return }
        const lift = 0.46 * beat(at, 1.35, 0.66) + 0.94 * beat(at, 3.53, 0.55)
          + 0.73 * beat(at, 5.34, 0.69) + 0.51 * beat(at, 7.12, 0.31)
        hand[0] = -0.29 + 0.15 * lift
        hand[1] = 0.91 + 0.56 * lift
        hand[2] = 0.14 + 0.29 * lift
        g.right = hand
      }
    }
    case 'musico': {
      const a = s.actor(10, 0, 0, PI),
        play = guitar(a)
      const modelTip = model(a.node, (b) => b.box(-0.14, 0.172, 0.926, 0.16, 0.008, 0.072, 0x80ab65, -0.51))
      s.zone(0.15, -0.974, 0.39)
      return (t) => {
        play(t)
        loops.musico = a
        if (!s.done.has('tip'))
          s.action('Dejar una propina', () => {
            s.done.add('tip')
            say(a, 'musico', s.player, time)
            modelTip.visible = true
          })
        modelTip.visible = s.done.has('tip')
      }
    }
    case 'malabares': {
      const a = s.actor(10, 0, 0, -east)
      const act = trick(a)
      return (t, p, cycle) => {
        const redTime = (cycle + 12) % 24
        const k = ease((redTime - 11.16) / 1.6) * (1 - ease((redTime - 21.4) / 1.84))
        a.place(0, 0.89 - 2.04 * k, -east + 0.165 * Math.sin(t * 0.94))
        act(t)
      }
    }
    case 'foto': {
      const a = s.actor(7, 0, 0, south, 1.021),
        f = s.actor(14, 0.27, -3.3, 0)
      const friend = s.actor(1, -0.84, 0.047, 2.937, 0.954),
        dad = s.actor(2, -1.484, 0.155, 2.88, 1.022)
      const play = party(s, a, f)
      return (t) => {
        play(t)
        friend.right = [-0.226, 1.44 + 0.23 * Math.sin(t * 4), 0.241]
        dad.left = [0.305, 1.235, 0.19]
        s.speak(f, 'foto', 0.45)
      }
    }
    case 'perros': {
      const rig = group(root),
        dogs = paseo(rig)
      const contacts = rig.children.filter((o) => o.isGroup).map((o) => [o, s.zone(0, 0, 0.31 * o.scale.x)])
      let walked = 0
      const a = s.actor(3, 0, 0, PI)
      a.left = [0.235, 1.03, 0.354]
      a.right = [-0.235, 1.03, 0.354]
      function placePack(blocked) {
        const u = walked * 0.322 - 0.37,
          x = 3.53 * Math.sin(u),
          z = -5.65 * Math.sin(u)
        const turn = Math.cos(u) > 0 ? Math.atan2(3.53, -5.65) : Math.atan2(-3.53, 5.65)
        let heading = turn
        if (Math.abs(Math.cos(u)) < 0.26)
          heading = Math.atan2(3.53, -5.65) + PI * ease((0.26 - Math.cos(u)) / 0.52)
        a.place(x, z, heading)
        rig.position.set(x, 0, z)
        rig.rotation.y = heading
        dogs(walked, blocked ? 0 : clamp(Math.abs(Math.cos(u)) * 1.4))
        for (const [q, c] of contacts) {
          c.x = s.x + x + q.position.x * Math.cos(heading) + q.position.z * Math.sin(heading)
          c.z = s.z + z - q.position.x * Math.sin(heading) + q.position.z * Math.cos(heading)
        }
      }
      s.reset = () => {
        walked = 0
        placePack(false)
      }
      return (t, p, cycle, dt) => {
        const close = (o) => (p.drive ? bodyGap(p, o.x, o.z) < 0.98 : distance(p, o.x, o.z) < 0.93)
        const blocked = close(a) || contacts.some(([, c]) => close(c)) || a.fallTime != null || a.recover
        if (!blocked) walked += Math.min(dt, 0.05)
        placePack(blocked)
        if (distance(p, a.x, a.z) < 6) s.speak(a, 'perros', 0.6)
      }
    }
    case 'pelea': {
      const a = s.actor(5, -0.647, 0, 1.355),
        b = s.actor(12, 0.647, 0, -1.32, 1.046)
      return (t) => {
        s.speak(a, 'pelea', 0.4)
        s.speak(b, 'tarde', 3.65)
        s.speak(a, 'bronca', 6.44)
        for (const [i, o] of [a, b].entries()) {
          const talk = o.talk > 0.05,
            k = talk ? 1 : 0.16
          o.left = [
            0.26 + k * 0.17 * Math.sin(t * 7),
            1.134 + 0.217 * k * Math.sin(8 * t + i),
            0.22 + 0.162 * k,
          ]
          o.right =
            i && !talk
              ? [-0.121, 1.608, 0.139]
              : [-0.27 - 0.11 * k, 1.173 + 0.24 * k * Math.cos(6 * t + i), 0.311]
          o.node.rotation.y = (i ? -1.32 : 1.355) + 0.14 * Math.sin(t * 3 + i * 2)
        }
        if (s.near > 26) {
          s.near = 0
          s.done.clear()
        }
      }
    }
    case 'turista':
    case 'medias': {
      const tourist = s.key === 'turista'
      const a = s.actor(tourist ? 9 : 4, 0, 0, PI)
      if (tourist) {
        model(a.node, (b) => {
          b.cyl(0, 1.705, 0, 0.203, 0.018, 0xcda763, 22)
          b.cyl(0, 1.709, 0, 0.135, 0.086, 0xe1b878, 19, 0, 0.111)
          b.cyl(0, 1.726, 0, 0.133, 0.023, 0x6d4523, 20)
          b.box(0, 1.193, 0.202, 0.188, 0.113, 0.069, ink)
          lens(b, 0, 1.19, 0.24, 0.51)
          for (let i of [-1, 1]) rod(b, [i * 0.096, 1.19, 0.199], [i * 0.11, 1.46, 0.039], 0.009, 0x493524)
          b.box(0.218, 1.087, 0.334, 0.262, 0.008, 0.244, 0xe6cc94)
          for (let j = 0; j < 6; j++) b.box(0.124 + j * 0.04, 1.094, 0.33, 0.009, 0.003, 0.204, 0x80705e)
        })
      } else {
        model(a.node, (b) => {
          b.box(0.223, 1.081, 0.338, 0.333, 0.137, 0.254, 0x554638)
          for (let j = 0; j < 6; j++) {
            const x = 0.112 + (j % 3) * 0.109,
              z = 0.287 + Math.floor(j / 3) * 0.103
            rod(b, [x, 1.121, z], [x, 1.232, z], 0.048, [0x3f4553, white, 0x596679][j % 3], 0.048, 13)
            b.cyl(x, 1.153, z, 0.051, 0.034, red, 13)
          }
        })
        sign(a.node, 15, 0.221, 1.069, 0.467, 0.299, 0.087)
      }
      a.left = [0.214, 1.012, 0.33]
      s.reset = () => a.place(0, 0, PI)
      return (t, p, cycle, dt) => {
        const d = distance(p, a.x, a.z)
        const reply = tourist ? 'obvio' : 'oferta'
        const answered = s.done.has(reply)
        a.right = [-0.273, 1.166 + 0.176 * Math.sin(t * 4), 0.345]
        if (a.fallTime != null || a.recover || p.drive || p.transit || p.ride || d >= 7) return
        if (tourist && answered) {
          a.face(-s.x, -s.z)
          a.right = [-0.31, 1.42, 0.494]
          return
        }
        a.face(p.x - s.x, p.z - s.z)
        if (s.near > 1.25 && d > 1.85) {
          const v = a.node.rotation.y,
            step = Math.min(dt, d - 1.85)
          const x = a.x + step * Math.sin(v),
            z = a.z + step * Math.cos(v)
          if (
            distance(s, x, z) <= 2 &&
            !vehicles.some((o) => Math.abs(o.x - x) < 8 && Math.abs(o.z - z) < 8 && bodyGap(o, x, z) < 0.64)
          )
            a.place(x - s.x, z - s.z)
        }
        if (d > 4.6 || answered) return
        const asked = s.question(a, 0.32)
        if (!s.done.has('requested'))
          s.action(
            tourist ? 'Señalar el Obelisco' : 'Ver las medias',
            () => {
              if (tourist && gesture?.('turista', s) === false) return
              s.done.add('requested')
            },
            4.6,
            false,
            a,
          )
        if (asked && (s.done.has('requested') || (!tourist && s.near > 7.15))) s.speak(a, reply)
      }
    }
    case 'cafe': {
      const a = s.actor(6, 0, 0.058, PI)
      coffee(s)
      s.zone(0, -0.61, 0.491)
      model(a.node, (b) => {
        b.cyl(0, 1.707, 0, 0.127, 0.082, red, 16, 0, 0.1)
      })
      s.reset = () => {
        a.handoff = 0
      }
      return (t, p) => {
        a.left = [0.238, 1.204 + 0.068 * Math.sin(3 * t), 0.236]
        servingArm(a)
        const asked = s.question(a, 0.35)
        if (asked && s.done.has('ordered') && !s.done.has('served') && (!gesture || s.done.has('received'))) {
          s.done.add('served')
          thump(0.031)
          s.notify('¡Acá tenés tu cortado!')
        }
        if (!s.done.has('ordered'))
          s.action(
            'Pedir un cortado',
            () => {
              if (gesture?.('cafe', s) === false) return
              s.done.add('ordered')
            },
            3.65,
          )
      }
    }
    case 'moto': {
      const a = s.actor(10, -2, 0, east, 1, 0.39),
        bike = delivery(a)
      a.bike = true
      a.road = true
      let elapsed = 0
      s.reset = () => {
        elapsed = 0
        a.absent = false
        a.seat = 1
        a.platform = 0.39
      }
      return (t, p, cycle, dt) => {
        const idling = elapsed % 38 < 5 || (elapsed % 38 > 14 && elapsed % 38 < 19)
        const hold =
          idling &&
          !a.absent &&
          (distance(p, a.x + 0.42, a.z) < 1.19 ||
            vehicles.some((c) => Math.abs(c.x - a.x) < 7 && bodyGap(c, a.x + 0.57, a.z) < 0.51))
        if (!hold) elapsed += dt
        const k = elapsed % 38,
          v = 20 * ease(k / 5) + 19 * ease((k - 14) / 5)
        a.place(
          -20 + v,
          -2.44 + 2.39 * ease((k - 1.8) / 3) - 2.47 * ease((k - 14) / 3),
          east - 0.187 * Math.sin(clamp((k - 1) / 4) * PI),
        )
        bike(v)
        if (k > 5 && k < 13) s.speak(a, 'moto', 0.1)
        a.node.visible = k < 19
        a.absent = k >= 19
        if (k > 19) s.done.clear()
      }
    }
    case 'bondi': {
      const a = s.actor(3, 0, 0, -0.71)
      // Keep the spectator and runner on the western edge of the island.
      // Only the explicit visit stages a bus. Otherwise wait for a real arrival.
      const route = routes.find((r) => r.stations && r.cars.length && !r.cars[0].south)
      const stop = route?.stations.find((t) => Math.abs(route.at(t)[1] - s.z) < 12)
      let coach, chase, wait
      s.reset = () => {
        coach = null
        wait = chase = 0
        a.place(0, 0, -0.71)
      }
      function waveAt(v) {
        coach = v
        v.lastStop = stop
        s.done.delete('bondi')
      }
      s.preview = () => {
        if (stop == null) return
        const candidates = route.cars.filter((v) => !v.driven && !v.busy && !v.parked)
        for (const offset of [13, 10, 7, 3, 0]) {
          const t = stop - offset
          const [x, z, a] = route.at(t)
          const v = candidates.sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]
          if (!v || vehicles.some((o) => o !== v && overlap({ x, z, a, bus: true }, o) > -0.95)) continue
          Object.assign(v, { x, z, a, t, hold: 0, speed: 6.3, shift: 0, pendingShift: 0, steer: 0, open: 0 })
          route.cars.sort((a, b) => a.t - b.t)
          waveAt(v)
          return
        }
      }
      return (t, p, cycle, dt) => {
        if (!coach && stop != null && t > wait && s.d < 19 && !p.transit) {
          const next = route.cars.find(
            (v) => !v.driven && !v.busy && !v.hold && v.speed > 1.5 && v.t < stop && stop - v.t < 31,
          )
          if (next) waveAt(next)
        }
        if (coach && !chase) {
          if (coach.driven || coach.busy || coach.t > stop + 12 || coach.t < stop - 33) coach = null
          else if (coach.speed > 1.8 && coach.z - s.z < 4.15) chase = dt
        }
        if (chase) {
          const follow = (k) => -5.24 * ease(k / 2.28) * (1 - ease((k - 4.1) / 4.55))
          const z = follow(chase + dt)
          if (distance(p, s.x, s.z + z) > 0.83 || distance(p, s.x, s.z + z) >= distance(p, a.x, a.z))
            chase += dt
          a.place(0, follow(chase), -PI + PI * ease((chase - 3.6) / 0.57))
          if (chase < 3.5) s.speak(a, 'bondi')
          if (chase > 8.7) {
            coach = null
            chase = 0
            wait = t + 14
          }
        } else a.face(coach ? coach.x - s.x : -2, coach ? coach.z - s.z : 3.5)
        const waving = coach && chase < 2.63
        a.left = waving ? [0.376 + 0.106 * Math.cos(8 * t), 1.806 + 0.093 * Math.sin(9 * t), 0.238] : null
        a.right = chase > 2.6 && chase < 3.86 ? [-0.42, 1.435, 0.332] : null
      }
    }
    case 'cruce': {
      const a = s.actor(13, 0, 0, PI)
      a.road = true
      let dir, pause
      s.reset = () => {
        s.progress = pause = 0
        dir = 1
        a.place(0, 0, PI - 0.147)
      }
      return (t, p, cycle, dt) => {
        if (a.fallTime != null || a.recover) return
        if (pause > 0) {
          pause -= dt
          a.right = null
          if (pause <= 0) {
            dir = -dir
            s.done.clear()
          }
          return
        }
        const progress = clamp(s.progress + dir * dt * 1.51, 0, 14.9)
        const x = s.x + (2.21 * progress) / 14.9,
          z = s.z - progress
        const approaching = (o) => {
          if (Math.abs(o.x - x) > 12 || Math.abs(o.z - z) > 12) return false
          // Check the next footfall against the actual oriented body and
          // the swept nose, before committing progress. Let receding cars go.
          const gap = bodyGap(o, x, z)
          if (gap < 0.68 && gap <= bodyGap(o, a.x, a.z)) return true
          const [side, front] = local(o, x, z)
          return front > 0 && Math.abs(side) < 1.48 && gap < 0.69 + Math.max(0, o.speed) * 0.38
        }
        const blocked = p.drive && approaching(p) ? p : vehicles.find(approaching)
        if (!blocked && (p.drive || distance(p, x, z) > 0.87 || distance(p, x, z) > distance(p, a.x, a.z))) {
          s.progress = progress
          a.place(x - s.x, z - s.z, (dir > 0 ? PI : 0) - 0.147)
          if (progress === 0 || progress === 14.9) pause = 4.5 + Math.random() * 4
        }
        const car = blocked || (p.drive && bodyGap(p, x, z) < 2.66 ? p : null)
        if (car) {
          a.face(car.x - s.x, car.z - s.z)
          a.right = [-0.395, 1.467 + 0.068 * Math.sin(t * 7), 0.333]
          s.speak(a, 'cruce')
        } else a.right = null
      }
    }
    default:
      return streetCar(s)
  }
}

function streetCar(s) {
  const help = s.key === 'ayuda',
    taxi = s.key === 'taxi',
    wash = s.key === 'limpia'
  const a = s.actor(wash ? 12 : 6, 0, 0)
  const b = help ? s.actor(4, 0, 0) : null
  const tool = group(a.node)
  if (!help) {
    model(a.node, (m) => {
      if (!wash && !taxi) {
        m.cyl(0, 1.692, 0, 0.121, 0.087, 0xd42b15, 16, 0, 0.088)
        ball(m, 0, 1.703, 0.09, 0.122, 0.014, 0.123, red)
        for (let i of [-1, 1]) rod(m, [0.111 * i, 0.94, 0.155], [0.133 * i, 1.393, 0.109], 0.032, 0xebd247)
      }
    })
    if (wash) {
      model(tool, (m) => {
        rod(m, [0, 0, 0], [0, 0.283, 0], 0.014, 0x36716c)
        m.box(0, 0.306, 0, 0.361, 0.043, 0.026, amber)
        m.box(0, 0.332, 0, 0.37, 0.017, 0.036, ink)
      })
      model(a.node, (m) => {
        m.cyl(0.245, 0.887, 0.151, 0.051, 0.181, 0x3898ac, 11)
        m.cyl(0.245, 1.061, 0.151, 0.027, 0.061, white)
        m.box(0.245, 1.135, 0.164, 0.037, 0.035, 0.104, red)
      })
      a.left = [0.24, 1.012, 0.151]
    } else if (!taxi) model(tool, (m) => m.box(0, -0.156, 0, 0.142, 0.309, 0.018, red, 0.276))
  }
  if (help) a.road = b.road = true
  s.reset = () => {
    const v = s.target || waitCar(s.x, s.z, east, taxi ? 12 : help ? 1 : 5)
    s.car = v
    s.fixed = !s.target
    if (s.fixed) {
      if (!vehicles.includes(v)) {
        s.missing = true
        return
      }
      v.reserved = true
    }
    s.missing = false
    s.origin = v.x
    s.assist = 0
    s.release = undefined
    s.away = false
    s.assistStart = 0
    s.meters = 0
    s.finished = false
    s.thanked = false
  }
  s.clear = () => {
    if (s.fixed && s.car) {
      const j = vehicles.indexOf(s.car)
      if (j >= 0) vehicles.splice(j, 1)
    }
    s.target = null
  }
  return (t, p, cycle, dt) => {
    const car = s.car
    if (s.missing || !car || (!s.fixed && (car.speed > 1 || distance(car, s.x, s.z) > 1.8))) {
      s.end()
      return
    }
    if (help) {
      let speed = s.finished
        ? clamp((t - s.finishAt) * 1.6, 0.63, 4.03)
        : s.assist
          ? 1.28
          : t > 2.5
            ? 0.247
            : 0
      let dx = dt * speed
      const next = { ...car, x: car.x + dx }
      if (
        vehicles.some((v) => v !== car && Math.abs(v.x - car.x) < 10 && overlap(next, v) > 0) ||
        walkers.some(
          (w) =>
            w !== a &&
            w !== b &&
            !w.absent &&
            w.x > car.x &&
            w.x - car.x < 4 &&
            bodyGap(next, w.x, w.z) < 0.37,
        ) ||
        (bodyGap(next, p.x, p.z) < 0.4 && p.x > car.x)
      )
        dx = 0
      if (s.meters > 20) dx = 0
      car.x += dx
      car.spin += dx / 0.306
      s.meters += dx
      let mid = -lengthOf(car) - 0.49 + Math.min(s.meters, s.release ?? 100)
      for (const [i, actor] of [a, b].entries()) {
        actor.place(mid, i ? 0.641 : -0.641, east)
        actor.left = s.finished ? null : [0.173, 0.982, 0.53]
        actor.right = s.finished ? null : [-0.173, 0.982, 0.53]
        actor.road = true
      }
      if (s.finished) {
        if (!s.assist) s.done.add('gracias')
        a.right = [-0.27, 1.55 + 0.17 * Math.sin(6 * t), 0.24]
        s.speak(a, 'gracias')
        if (t - s.finishAt > 12 && s.d > 23) s.end()
        return
      }
      if (!s.assist) s.speak(a, 'ayuda', 0.41)
      const d = distance(p, s.x + mid, s.z)
      if (s.assist) {
        if (d > 4.35 || p.drive || p.ride) {
          s.assist = 0
        } else {
          const progress = clamp((s.meters - s.assistStart) / 3.14)
          const targetX = car.x - lengthOf(car) - 0.807
          const [X, Z] = collide(
            p.x + dx + clamp(targetX - p.x - dx, 0, dt * 1.2),
            p.z + clamp(car.z - p.z, -1.55 * dt, 1.55 * dt),
            0.31,
          )
          if (
            X > p.x &&
            X < car.x - lengthOf(car) - 0.36 &&
            !vehicles.some((o) => o !== car && bodyGap(o, X, Z) < 0.33)
          ) {
            p.x = X
            p.z = Z
          }
          s.action(
            'Soltar · ' + Math.floor(100 * progress) + ' %',
            () => {
              s.assist = 0
            },
            9,
          )
        }
      } else if (d < 3.43 && !p.drive && p.x < car.x - 1.86) {
        s.action(
          'Ayudar a empujar',
          () => {
            if (gesture?.('ayuda', s) === false) return
            s.assist = 1
            s.assistStart = s.meters
            say(a, 'empuja', p, time)
          },
          9,
        )
      }
      if (s.meters > (s.assist ? s.assistStart + 3.14 : 5.62)) {
        s.finished = true
        s.release = s.meters
        s.finishAt = t
        thump(0.19)
        if (s.assist) s.notify('¡Arrancó! Les diste una mano.')
      }
      return
    }
    if (taxi) {
      car.noDriver = true
      a.place(0.094, -0.38, east + 0.8 * ease(t / 1.45))
      a.seat = 1
      a.left = [0.24, 1.18, 0.405]
      a.right = [-0.282, 1.44 + 0.119 * Math.sin(t * 5), 0.256]
      if (s.near > 0.6 && !s.done.has('taxi')) {
        if (s.speak(a, 'taxi')) horn()
      }
      return
    }
    const from = wash ? 0.752 : 0.083
    const [x, z] = mount(car, -1.243 - (wash ? 0.16 : 1.913) * (1 - ease(t / 2.14)), from)
    a.place(x - s.x, z - s.z, car.a + east)
    const asked = s.question(a, 1.1)
    if (wash) {
      const now = s.done.has('accepted') ? t - s.washAt : t - 2.21
      const k = clamp(now / 0.658) * (1 - ease((now - 5.2) / 0.7))
      const reach = 0.22 + 0.392 * k
      a.right = [-0.183, 1.071 + 0.128 * k, reach]
      tool.position.set(...a.right)
      tool.rotation.z = -0.712 + 0.664 * Math.sin(t * 3.77) * k
      tool.rotation.x = 0.16 + 1.29 * k
      if (asked && s.done.has('accepted') && t - s.washAt > 5.2) s.speak(a, 'listo')
      if (!s.done.has('accepted'))
        s.action(
          'Bajar la ventanilla',
          () => {
            s.washAt = t
            s.done.add('accepted')
          },
          6,
          p.drive,
        )
    } else {
      a.right = [-0.285, 0.981, 0.231]
      a.left = [0.283, 1.355 + 0.169 * Math.sin(t * 4), 0.247]
      tool.position.set(...a.right)
      if (asked && s.done.has('requested') && !s.done.has('cuida')) {
        s.done.add('cuida')
        s.notify('Te lo cuido. ¡Andá tranquilo!')
      }
      if (!s.done.has('requested'))
        s.action(
          'Dejar el auto a su cuidado',
          () => {
            s.done.add('requested')
          },
          5,
        )
      if (s.d > 7 && s.done.has('cuida')) s.away = true
      if (s.away && s.d < 4.8) s.speak(a, 'vuelta')
    }
  }
}

// The two mobile events keep their traffic slot, collision box, route and lane logic.
function selectCar(key, preview = false) {
  const obj = mobile[key],
    lane = routes[key === 'same' ? 8 : 1]
  if (obj.car && (!preview || (Math.abs(obj.car.z) < 325 && obj.car.speed > 3))) return obj.car
  const good = lane.cars.filter(
    (o) =>
      !o.driven &&
      !o.busy &&
      !o.special &&
      o.speed > 2.2 &&
      Math.abs(o.z) > 83 &&
      Math.abs(o.z) < 435 &&
      !vehicles.some(
        (v) =>
          v !== o &&
          Math.abs(v.x - o.x) < 4 &&
          Math.abs(v.z - o.z) < 7 &&
          overlap({ ...o, special: key }, v) > 0,
      ),
  )
  if (!good.length) return obj.car
  if (obj.car) {
    delete obj.car.special
    obj.car.priority = false
  }
  const pick = good[Math.floor(Math.random() * good.length)]
  obj.car = pick
  pick.special = key
  return pick
}
function crew(row,notice) {
  const s = new Stage(row)
  s.notify=notice
  film.push(s)
  s.start()
}
export function beginEvents(notice) {
  for (const actor of walkers) if (actor.chef) pizzaCrew.push(actor)
  for (const row of agenda) {
    const key = row[0]
    if (interviews.includes(key)) {
      crew(row,notice)
      continue
    }
    if (key === 'same' || key === 'fiat') {
      const root = group(scene)
      mobile[key] = { root, draw: eventCar(root, key === 'same') }
      selectCar(key)
    } else {
      const s = new Stage(row)
      s.notify = notice
      sites.push(s)
    }
  }
  park = new Stage(['trapito', 'Trapito', '', 0, 0])
  clean = new Stage(['limpia', 'Limpiavidrios', '', 0, 0])
  park.notify = clean.notify = notice
  // These carts use the same model, handoff point and coffee animation as
  // the normal Corrientes event. Props are built only when approached.
  for (const [, x, z] of cafesBrote().slice(1)) {
    const cart = new Stage(['cafe', 'Café al paso', '', x, z])
    cart.supplyCart = true
    cart.notify = notice
    outbreakCarts.push(cart)
  }
}
function roadside(s, car) {
  if (s.active) s.end()
  s.x = car.x
  s.z = car.z
  s.root.position.set(s.x, 0.049, s.z)
  s.target = car
  s.start()
}
function stoppedBySignal(p) {
  const lateral = Math.abs(p.x + 0.024 * p.z)
  return (
    (lateral > 13 && lateral < 52 && Math.abs(p.z - Math.round(p.z / 132) * 132) < 28) ||
    (Math.abs(p.z) < 12 && [-451, -322, -193, -56, 61, 197, 332, 464].some((x) => Math.abs(p.x - x) < 28))
  )
}
function reactive(p, dt, outbreak) {
  if (outbreak) {
    previousCar = parkedHere = null
    drivenMeters = 0
    park.end()
  } else if (p.drive && !p.change) drivenMeters += Math.abs(p.speed) * dt
  if (
    previousCar &&
    !p.car &&
    !p.drive &&
    !p.transit &&
    !previousCar.bus &&
    previousCar.parked &&
    distance(p, previousCar.x, previousCar.z) < 4.75
  ) {
    // Only an actual parking manoeuvre on the commercial stretch of
    // Corrientes can attract an attendant. Never create one at the door.
    if (drivenMeters > 9 && Math.abs(p.z) < 14 && Math.abs(p.x) > 77 && !park.active) {
      parkedHere = { car: previousCar, at: time + 3 }
    }
    drivenMeters = 0
  }
  if (parkedHere) {
    const { car, at } = parkedHere
    if (p.change || p.drive || !car.parked || distance(p, car.x, car.z) > 11) parkedHere = null
    else if (time >= at) {
      const [x, z] = mount(car, -3.17, 0.08)
      if (vehicles.every((v) => v === car || bodyGap(v, x, z) > 0.48) && distance(p, x, z) > 1.48)
        roadside(park, car)
      parkedHere = null
    }
  }
  previousCar = outbreak ? null : p.car || p.change?.o
  if (p.drive && !p.bus && Math.abs(p.speed) < 0.25 && stoppedBySignal(p)) {
    stopped += dt
    if (stopped > 1.5 && time > lastStop + 37 && !clean.active) {
      const [x, z] = mount(p.car, -1.38, 0.75)
      if (!vehicles.some((v) => v !== p.car && bodyGap(v, x, z) < 0.38)) {
        roadside(clean, p.car)
        lastStop = time
      }
    }
  } else stopped = 0
  if (p.drive && Math.abs(p.speed) > 1.24 && time > lastRoadRage + 25) {
    for (const o of vehicles) {
      if (o.driven || o.parked || o.special || o.id < 12 || o.id >= 15 || distance(o, p.x, p.z) > 8) continue
      const [x, z] = local(o, p.x, p.z)
      if (z > 1 && Math.abs(x) < 2.75 && Math.abs(Math.sin(p.a - o.a)) > 0.34) {
        horn(0.091)
        say({ ...o, active: true }, 'taxi', p, time)
        lastRoadRage = time
        break
      }
    }
  }
}
export function visitEvent(key, p) {
  const row = agenda.find((v) => v[0] === key)
  if (!row) return
  hush()
  prompt = null
  focus = key
  const s = sites.find((s) => s.key === key)
  if (s) s.start()
  s?.preview?.()
  let x = s?.x ?? row[3],
    z = s?.z ?? row[4],
    X = x + row[5],
    Z = z + row[6]
  if (mobile[key]) {
    const o = selectCar(key, true)
    if (!o) return
    // Watch from the verge. Keep the streetlight poles out of the line of sight.
    const side = key === 'same' ? 6.31 : -5.28
    const lead = o.speed * 1.39 + 5.12
    for (const adjust of [0, 1.6, -1.6, 3.2, -3.2, 4.8]) {
      ;[X, Z] = mount(o, side, lead + adjust)
      ;[x, z] = mount(o, 0, lead + adjust - 6.24)
      const pole = Math.round((Z + 490) / 38) * 38 - 490
      if (Math.abs(pole) < 122 || (pole - Z) * Math.sign(z - Z) < -1 || Math.abs(pole - Z) > 4.65) break
    }
  }
  // Never place the observer inside traffic or a parked vehicle.
  const open = (a, b) =>
    !vehicles.some((o) => Math.abs(o.x - a) < 9 && Math.abs(o.z - b) < 9 && bodyGap(o, a, b) < 0.92)
  for (let i = 0; i < 28; i++) {
    const r = i === 0 ? 0 : Math.ceil(i / 8) * 0.916,
      a = i * 2.4
    const [tx, tz] = collide(X + r * Math.sin(a), Z + r * Math.cos(a), 0.35)
    if (open(tx, tz)) {
      X = tx
      Z = tz
      break
    }
  }
  if (key === 'agua') x += 0.5 // Frame both speakers with the camera operator on the left.
  const pitch = -Math.atan2(interviews.includes(key) ? 0.267 : 0.523, Math.hypot(X - x, Z - z))
  Object.assign(p, {
    x: X,
    z: Z,
    y: 1.71 + (s?.height || 0),
    a: Math.atan2(x - X, z - Z),
    pitch,
    look: 0,
    drive: false,
    ride: '',
    speed: 0,
    indoors: false,
  })
}
// Stagger encounters during ordinary exploration. Only change the cast
// behind the camera or in the distance, never under the player's feet.
let nextEncounter = 0
function canChange(s, p) {
  if (s.d > 54) return true
  if (s.d < 10) return false
  const yaw = p.a + (p.look || 0)
  return (s.x - p.x) * Math.sin(yaw) + (s.z - p.z) * Math.cos(yaw) < -3
}
function naturalEncounter(p, state) {
  if (time < nextEncounter || p.indoors || p.ride) return
  const opening = nextEncounter === 0 && !focus
  const available = sites.filter((s) => {
    if (state.outbreak && (s.key === 'trapito' || s.key === 'cafe')) return false
    if (s.active || s.d > 74 || time < s.next || s.d < 10 || (!opening && !canChange(s, p))) return false
    if (s.key === 'foto' && state.rain > 0.51) return false
    if (s.key === 'cafe' && (state.hour < 6 || state.hour > 12)) return false
    // Keep nearby conversations intelligible.
    return !sites.some((other) => other.active && distance(other, s.x, s.z) < 16)
  })
  if (!available.length) {
    nextEncounter = time + 0.48
    return
  }
  const s = available[Math.floor(available.length * Math.random())]
  if (opening || Math.random() < 0.77) s.start()
  else s.next = time + 13 + 28 * Math.random()
  if (opening && Math.random() < 0.75) {
    const others = available.filter((o) => distance(o, s.x, s.z) > 18)
    others[Math.floor(others.length * Math.random())]?.start()
  }
  nextEncounter = time + 2.55 + Math.random() * 5
}
export function eventStep(p, state, dt, paused) {
  time = state.time
  if (!paused) {
    prompt = null
    for (const chef of pizzaCrew) {
      servingArm(chef)
      chef.left = [0.233, 1.169 + 0.031 * Math.sin(time * 1.7 + chef.phase), 0.316]
    }
    delete loops.musico
    reactive(p, dt, state.outbreak)
    for (const key in mobile) {
      const m = mobile[key],
        o = selectCar(key)
      m.root.visible = !!o && distance(o, p.x, p.z) < 207
      if (!o) continue
      if (key === 'same') {
        o.priority = true
        for (const v of routes[8].cars) {
          const [, z] = local(o, v.x, v.z)
          v.priority = z >= 0 && z < 24
        }
      }
      if (m.root.visible) m.draw(o, time)
      loops[key] = o
    }
    for (const s of sites) {
      s.d = distance(p, s.x, s.z)
      if (state.outbreak && s.key === 'trapito') s.end()
    }
    naturalEncounter(p, state)
    for (const s of [...film, ...sites, ...outbreakCarts, park, clean]) {
      s.player = p
      s.d = distance(p, s.x, s.z)
      if (s.outbreakService && !state.outbreak) {
        s.outbreakService = false
        s.end()
        continue
      }
      const supplies = state.outbreak && s.key === 'cafe'
      if (supplies && (!s.active || s.interrupted) && s.d < 70) {
        s.outbreakService = true
        s.start()
      }
      if (s.key === 'cafe' && s.actors.length) s.actors[0].service = !!supplies
      const pinned = supplies || focus === s.key
      if (!s.active) continue
      const fixed = film.includes(s)
      if (!fixed && (s.d > 84 || (!pinned && s.elapsed > s.lifetime && s.d > 17 && canChange(s, p)))) {
        if (pinned) focus = ''
        s.end()
        continue
      }
      if (fixed && s.d > 87) {
        s.root.visible = false
        continue
      }
      s.root.visible = true
      if (s.lead?.alarmed || s.actors.some((o) => o.alarmed)) {
        // The walker simulation owns the bodies until everyone is back.
        // Hide carried props and end any line currently playing.
        s.interrupted = true
        s.assist = 0
        if (s.lead) s.lead.interrupted = true
        if (s.key === 'perros' || s.key === 'foto') {
          s.root.visible = false
          for (const obstacle of s.obstacles) obstacle.absent = true
        }
        for (const actor of s.actors) {
          actor.active = false
          actor.talk = 0
          actor.node.visible = false
        }
        if (!fixed && s.actors.some((o) => o.down && o.absent) && canChange(s, p)) {
          if (pinned) focus = ''
          s.end()
        }
        continue
      }
      if (s.interrupted) {
        s.interrupted = false
        if (s.lead) s.lead.interrupted = false
        for (const obstacle of s.obstacles) obstacle.absent = false
        s.near = 0
        for (const actor of s.actors) actor.active = true
      }
      s.elapsed += dt
      if (s.d < 9.4) s.near += dt
      else if (s.d > 14 && s.near > 0 && s.key !== 'ayuda' && s.key !== 'trapito') {
        s.near = 0
        s.done.clear()
      }
      s.update(s.elapsed, p, state.cycle, dt)
      s.sync(dt)
    }
  }
  ambience(p, state, loops, paused)
}
export function eventPrompt(key) {
  return !key || key === prompt?.key ? prompt?.text || '' : ''
}
export function eventUse(key) {
  if (!prompt || (key && key !== prompt.key)) return false
  const fn = prompt.run
  prompt = null
  fn()
  return true
}
export function leaveEvents() {
  focus = ''
  prompt = null
  hush()
  previousCar = parkedHere = null
  drivenMeters = 0
}
export const festival = { sites, film, mobile, loops, outbreakCarts }
