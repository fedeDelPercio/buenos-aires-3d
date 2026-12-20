import { T, camera, renderer, u, clamp, mix } from './engine.js'
import { arms } from './manos.js'
import { tela } from './hinchada.js'
import { merienda } from './merienda.js'
import { efectivo } from './pago.js'
import { porcion } from './porciones.js'
import { onGesture, handoffPoint } from './calle.js'
import { lengthOf } from './dimensiones.js'
import { walkers } from './mobility.js'
import { ding, bite } from './audio.js'
import { busWheel } from './salon.js'

const { PI, sin, cos } = Math,
  V = (...args) => new T.Vector3(...args),
  Q = () => new T.Quaternion()
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const PAY = 1.04
const arc = (a, b, w) => a + Math.atan2(sin(b - a), cos(b - a)) * w
const rot = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
const basis = (x, y, z) => Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
const toEye = (v) => v.applyMatrix4(camera.matrixWorldInverse)
export function firstPerson(p, state, dash, notice, onConsumed) {
  const layer = new T.Scene(),
    eye = new T.PerspectiveCamera(64, 1, 0.018, 60)
  const hands = arms(layer),
    food = { cafe: porcion('cafe'), pizza: porcion('pizza') }
  const labels = {
    pizza: 'Comer la porción',
    cafe: 'Tomar el cortado',
    burger: 'Comer la hamburguesa',
    chocolate: 'Comer el alfajor',
    soda: 'Tomar la gaseosa',
  }
  const fill = new T.HemisphereLight(0xfff3e6, 0xbbadad, 1.54)
  const key = new T.DirectionalLight(0xfff4df, 1.8)
  const rim = new T.DirectionalLight(0xb8d5ff, 1.05)
  rim.position.set(0.8, 0.7, -0.7)
  const notes = efectivo()
  const flag = new T.Group(),
    fabric = tela(1.08, 0.65)
  const mast = new T.Mesh(
    new T.CylinderGeometry(0.014, 0.015, 1.44, 10),
    new T.MeshPhongMaterial({ color: 0xb3814d }),
  )
  const cloth = new T.Mesh(fabric.geo, fabric.m)
  cloth.position.y = 0.31
  mast.position.y = 0.268
  flag.add(mast, cloth)
  layer.add(flag)
  const waving = () =>
    state.bandera &&
    !state.outbreak &&
    !p.indoors &&
    !p.drive &&
    !p.ride &&
    !p.transit &&
    !p.shared &&
    !p.change
  function agitar(h) {
    const t = state.time * 4.8
    const pos = V(0.18 * Math.min(1, camera.aspect) + 0.069 * sin(t), -0.139 + 0.024 * cos(2 * t), -0.392)
    const grip = rot(-0.463, -0.13, -0.25 - 0.41 * sin(t))
    flag.position.copy(pos)
    flag.quaternion.copy(grip)
    h.put(
      'wheel',
      pos.clone().add(V(0.036, 0, 0.015).applyQuaternion(grip)),
      grip.multiply(basis(V(0, -1, 0), V(0, 0, -1), V(1, 0, 0))),
      V(0.32, -0.41, -0.091),
    )
  }
  layer.add(fill, key, rim, notes, ...Object.values(food))
  const button = document.querySelector('#consume'),
    hud = document.querySelector('#hud')
  let action = null,
    held = '',
    purchase = null,
    walkAmp = 0,
    phase = 0,
    mode = 'idle',
    previous = ''
  function ready() {
    return !!held && !waving() && !action && !p.shared && !p.drive && !p.change && !p.ride && !p.transit
  }
  function take(kind, s, cost = 0, seller = null) {
    if (action || p.drive || p.change || p.ride || p.transit || p.shared) return false
    if (labels[kind]) {
      if (held) {
        notice('Guardá el pedido en la mochila con I o hacé clic para consumirlo')
        return false
      }
      const guerrin = kind === 'pizza' && !seller
      const vendor = guerrin
        ? walkers
            .filter((o) => o.chef)
            .sort((l, r) => Math.abs(l.z - 0.21 - p.z) - Math.abs(r.z - 0.21 - p.z))[0]
        : seller || s?.actors[0]
      if (!vendor) return false
      if (!food[kind]) {
        food[kind] = merienda(kind)
        layer.add(food[kind])
      }
      if (cost && state.wallet.balance < cost) {
        notice('Saldo insuficiente · Ganá pesos con el taxi en el mapa (M)')
        return false
      }
      const X = guerrin ? -400.995 : vendor.x + 0.257,
        Z = guerrin ? vendor.z - 0.21 : vendor.z - 1.518
      const duration = clamp(Math.hypot(X - p.x, Z - p.z) / 2.9, 0.42, 1.29)
      action = {
        kind: 'buy',
        food: kind,
        guerrin,
        cost,
        s,
        vendor,
        t: 0,
        x: p.x,
        z: p.z,
        a: p.a,
        pitch: p.pitch,
        X,
        Z,
        duration,
      }
      food[kind].userData.consumo(0)
    } else if (kind === 'turista' || kind === 'ayuda') {
      action = { kind, s, t: 0, a: p.a, pitch: p.pitch }
    } else return false
    return true
  }
  onGesture(take)
  function consume() {
    if (!ready()) return false
    action = { kind: 'use', food: held, t: 0 }
    return true
  }
  function reset(discard = false) {
    if (action?.kind === 'buy') {
      action.vendor.handoff = 0
      if (action.s && !held) {
        action.s.done.delete('ordered')
        action.s.done.delete('served')
      }
    }
    if (action?.kind === 'ayuda') action.s.assist = 0
    if (discard || action?.kind === 'use') finish()
    action = null
    hidePrompt()
  }
  function finish() {
    if (purchase && held === 'cafe') {
      purchase.done.delete('ordered')
      purchase.done.delete('served')
      purchase.done.delete('received')
    }
    held = ''
    purchase = null
  }
  function tick(dt, walk) {
    const a = action
    walkAmp = mix(walkAmp, walk ? (walk < 0.31 ? 1.34 : 1) : 0, clamp(dt * 9))
    phase += dt * (walk < 0.31 && walk ? 7.1 : 5.1)
    if (!a) return
    // Keep the complete handoff, but shorten the time standing still in a horde.
    const pace = state.outbreak ? (a.kind === 'buy' ? 1.65 : a.kind === 'use' ? 1.35 : 1) : 1
    const t = (a.t += dt * pace)
    if (a.kind === 'buy') {
      const pizza = a.guerrin,
        k = ease(t / a.duration),
        q = t - a.duration
      // Approach the free space between diners before reaching across the counter.
      p.x = pizza ? mix(a.x, a.X, ease((k - 0.33) / 0.67)) : mix(a.x, a.X, k)
      p.z = mix(a.z, a.Z, pizza ? ease(k / 0.87) : k)
      p.a = arc(a.a, pizza ? PI / 2 : -0.107, k)
      p.pitch = mix(a.pitch, pizza ? -0.174 : -0.283, k)
      p.y = 1.71 + 0.01 * sin(3 * k * PI)
      if (q >= 0.643 && !a.paid) {
        a.paid = true
        ding()
      }
      const serve = q - PAY
      a.vendor.handoff =
        ease((q - 0.245) / 0.36) * (1 - ease((q - 0.719) / 0.3)) +
        ease(serve / 0.55) * (1 - ease((serve - 0.73) / 0.435))
      if (serve > 0.68 && !held) {
        if (a.cost && !state.wallet.spend(a.cost)) {
          reset()
          return
        }
        held = a.food
        purchase = a.s
        a.s?.done.add('received')
      }
      if (serve > 1.58) {
        a.vendor.handoff = 0
        action = null
      }
    } else if (a.kind === 'use') {
      if (t > 0.48 && !a.sounded) {
        bite(held)
        a.sounded = true
      }
      if (t > 1.63) {
        finish()
        action = null
        hidePrompt()
        // Only a completed drink or meal counts. Resetting an animation never does.
        onConsumed?.(a.food)
      }
    } else if (a.kind === 'turista') {
      const k = ease(t / 0.57)
      p.a = arc(a.a, Math.atan2(-p.x, -p.z), k)
      p.pitch = mix(a.pitch, Math.atan2(24, Math.hypot(p.x, p.z)), k)
      if (t > 2.16) action = null
    } else if (a.kind === 'ayuda') {
      if (!a.s.assist || a.s.finished || !a.s.active) {
        a.release ??= t
        if (t - a.release > 0.38) action = null
      }
      const k = ease(t / 0.69)
      if (a.release == null) {
        p.a = arc(a.a, PI / 2, k)
        p.pitch = mix(a.pitch, -0.423, k)
      }
    }
  }
  function lean() {
    const a = action
    if (a?.kind === 'buy') {
      const q = a.t - a.duration
      const k = ease((q + 0.19) / 0.63) * (1 - ease((q - PAY - 0.76) / 0.71))
      if (a.guerrin) camera.position.x += 0.224 * k
      else camera.position.z += 0.074 * k
      camera.position.y -= 0.073 * k
    } else if (a?.kind === 'ayuda') {
      const k = ease(a.t / 0.796) * (a.release == null ? 1 : 1 - ease((a.t - a.release) / 0.38))
      camera.position.x += 0.119 * k
      camera.position.y -= 0.142 * k
    }
  }
  function idle(h, swing = 0) {
    const S = h.s,
      t = state.time
    const height = Math.tan((eye.fov * PI) / 360),
      depth = 0.449 + swing * 0.055
    const x = Math.min(0.324, depth * height * eye.aspect * 0.858)
    const y = -height * depth * 1.04 + 0.005 * sin(t * 1.75) + 0.035 * swing
    const pos = V((x - 0.026 * swing) * S, y, -depth)
    const q = rot(-1.17 + 0.21 * swing, 0.45 * S, 0.55 * S)
    h.put('idle', pos, q, V(S * (x + 0.107), y - 0.208, -0.117))
  }
  function carry(h, kind) {
    const o = food[kind],
      pizza = kind === 'pizza',
      t = state.time
    const use = action?.kind === 'use' ? action.t : 0
    const biteTime = ease(use / 0.59) * (1 - ease((use - 0.95) / 0.54))
    const consumed = ease((use - 0.51) / 0.54),
      down = ease((use - 0.985) / 0.37)
    const enter = action?.kind === 'buy' ? action : null
    const q = enter ? enter.t - enter.duration - PAY : 2
    const give = ease((q - 0.595) / 0.295),
      back = ease((q - 0.89) / 0.57)
    const drift = sin(phase) * 0.012 * walkAmp
    const width = Math.min(1, camera.aspect / 0.99)
    const pose = V(
      (pizza ? 0.147 : 0.157) * width + drift,
      (pizza ? -0.126 : -0.103) + sin(t * 1.81) * 0.004 + cos(phase * 2) * walkAmp * 0.009,
      pizza ? -0.343 : -0.363,
    )
    const grip = rot(pizza ? 0.109 : 0.022, pizza ? 0.41 : -0.16, pizza ? -0.06 : -0.041)
    if (enter) {
      const present = toEye(V(...handoffPoint(enter.vendor)))
      if (kind === 'burger') present.x += 0.012
      const contact = V(0.041, -0.091, -0.683)
      const at = present.lerp(contact, give)
      pose.lerp(at, 1 - back)
      pose.y += 0.031 * sin(give * PI) + 0.038 * sin(back * PI)
      grip.slerp(rot(0.13, 0.035, 0), 1 - back)
    }
    if (use) {
      pose.lerp(pizza ? V(0.026, -0.084, -0.156) : V(0.016, -0.061, -0.139), biteTime)
      pose.y -= 0.44 * down
      grip.slerp(
        pizza
          ? rot(-0.107, 1.343, 0.132)
          : rot(kind === 'burger' || kind === 'chocolate' ? 0.28 : 1.12, -0.06, -0.055),
        biteTime,
      )
    }
    o.visible = q > -0.015
    o.position.copy(pose)
    o.quaternion.copy(grip)
    o.userData.consumo(consumed)
    // Palm underneath the slice or around the outside of the cup.
    const handRotation = pizza
      ? rot(PI / 2, PI, -0.22)
      : basis(V(0, -1, 0), V(0.05, 0, -0.999).normalize(), V(0.999, 0, 0.05).normalize())
    const offset = pizza
      ? V(0.024, -0.023, 0.019)
      : kind === 'burger'
        ? V(0.066, -0.015, 0.008)
        : kind === 'chocolate'
          ? V(0.046, -0.013, 0.003)
          : V(kind === 'soda' ? 0.049 : 0.055, -0.012, 0.004)
    const contact = offset.applyQuaternion(grip).add(pose)
    const reach = ease((q - 0.04) / 0.52)
    const target = V(0.263 * width, -0.38, -0.33).lerp(contact, reach)
    target.x += 0.065 * sin(reach * PI)
    h.put(
      pizza ? 'pizza' : 'cafe',
      target,
      grip.clone().multiply(handRotation),
      V(0.334 * width, -0.35, -0.079),
    )
  }
  function pay(h, a) {
    const q = a.t - a.duration
    const width = Math.min(1, camera.aspect)
    const show = ease((q + 0.218) / 0.424),
      give = ease((q - 0.2) / 0.454),
      release = ease((q - 0.686) / 0.481)
    const start = V(-0.169 * width, -0.345, -0.35)
    const center = V(-0.121 * width, -0.065, -0.315)
    const end = toEye(V(...handoffPoint(a.vendor))).add(V(-0.04, 0, 0.045))
    const pos = start.lerp(center, show).lerp(end, give)
    pos.y += 0.027 * sin(give * PI)
    const tilt = rot(-0.52, -0.11, 0.176).slerp(rot(-1.04, -0.08, 0.134), give)
    notes.visible = q > -0.184 && q < 0.947
    notes.position.copy(pos)
    notes.quaternion.copy(tilt)
    const palm = V(-0.036, -0.043, -0.022).applyQuaternion(tilt).add(pos)
    const angle = tilt.multiply(rot(0, PI, 0.08))
    const fall = V(-0.29 * width, -0.373, -0.381)
    h.put('pay', palm.lerp(fall, release), angle, V(-0.338 * width, -0.351, -0.098))
  }
  function point(h, a) {
    const k = ease((a.t - 0.15) / 0.441) * (1 - ease((a.t - 1.65) / 0.492))
    const target = toEye(V(0, 32, 0)).normalize()
    const pos = V(0.125 * Math.min(1, camera.aspect), -0.084, -0.417)
    const y = target.multiplyScalar(0.64).sub(pos).normalize()
    const x = V()
      .crossVectors(y, V(0.54, 1, 0.15))
      .normalize()
    const z = V().crossVectors(x, y)
    const q = basis(x, y, z)
    pos.x += 0.09 * (1 - k)
    pos.y -= 0.42 * (1 - k)
    pos.z += 0.19 * (1 - k)
    h.put('point', pos, q, V(0.265, -0.395, -0.17))
  }
  function push(h, a) {
    const car = a.s.car
    const k = ease((a.t - 0.065) / 0.796) * (a.release == null ? 1 : 1 - ease((a.t - a.release) / 0.38))
    const S = h.s
    // Anchor the palms to the tailgate, including during the initial approach.
    const pos = toEye(V(car.x - lengthOf(car) - 0.024, 0.971, car.z + S * 0.227))
    const from = V(S * 0.282, -0.466, -0.34)
    pos.lerp(from, 1 - k)
    const q = camera.quaternion
      .clone()
      .invert()
      .multiply(rot(0.0, -PI / 2, -S * 0.226))
    h.put('push', pos, q, V(S * 0.325, -0.424, -0.245))
  }
  function drive(h) {
    const bus = p.bus,
      wheel = bus ? busWheel : dash.userData.wheel
    const basisObj = bus ? wheel.parent : dash
    const m = new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse, basisObj.matrixWorld)
    const turn = bus ? wheel.rotation.y : -wheel.rotation.z
    const S = h.s
    const a = (S > 0 ? 0.434 : PI - 0.434) + clamp(turn, -0.954, 0.954)
    const radius = bus ? 0.231 : 0.174
    const center = V().setFromMatrixPosition(wheel.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    const wheelRot = Q().setFromRotationMatrix(m)
    if (!bus) wheelRot.multiply(rot(wheel.rotation.x, 0, 0))
    const x = V(-1, 0, 0).applyQuaternion(wheelRot)
    const y = (bus ? V(0, 0, 1) : V(0, 1, 0)).applyQuaternion(wheelRot)
    const z = V().crossVectors(x, y)
    const radial = x.clone().multiplyScalar(cos(a)).addScaledVector(y, sin(a))
    const tangent = x.clone().multiplyScalar(sin(a)).addScaledVector(y, -cos(a))
    const back = radial
      .clone()
      .multiplyScalar(bus ? 0.607 : 0.821)
      .addScaledVector(z, bus ? 0.795 : 0.571)
      .normalize()
    const pos = center.addScaledVector(radial, radius).addScaledVector(back, bus ? 0.043 : 0.04)
    const armBase = V(-S * 0.301, -0.347, -0.054)
    if (bus) armBase.y -= 0.112
    armBase.applyQuaternion(rot(0, p.a, 0)).applyQuaternion(camera.quaternion.clone().invert())
    h.put('wheel', pos, basis(tangent, V().crossVectors(back, tangent), back), armBase)
  }
  function hidePrompt() {
    button.hidden = true
    previous = ''
  }
  function draw(first) {
    let active = action?.kind || held || 'idle'
    if (p.change || (p.drive && !first) || p.shared) active = 'hidden'
    else if (p.drive) active = 'wheel'
    else if (p.ride || p.transit) active = 'idle'
    else if (!action && waving()) active = 'flag'
    flag.visible = active === 'flag'
    if (hud.dataset.hands !== active) hud.dataset.hands = active
    mode = active
    const prompt = ready() ? held : ''
    if (prompt !== previous) {
      previous = prompt
      button.hidden = !prompt
      button.querySelector('span').textContent = labels[prompt] || ''
    }
    if (active === 'hidden') return
    const worldDepth = active === 'wheel' || active === 'ayuda'
    eye.aspect = camera.aspect
    eye.fov = camera.fov
    eye.near = worldDepth ? camera.near : 0.018
    eye.far = camera.far
    eye.updateProjectionMatrix()
    const day = u.day.value,
      gold = u.gold.value
    fill.intensity = p.indoors ? 1.97 : 0.84 + 1.38 * day
    fill.color.setHex(p.indoors ? 0xffe4cf : 0xc6d9fc)
    key.intensity = p.indoors ? 1.52 : 0.37 + 1.51 * day
    key.color.setHex(p.indoors || gold > 0.57 ? 0xffd3af : 0xfff2df)
    key.position.set(-0.48, 0.91, 0.37)
    rim.intensity = 0.52 + day * 0.32
    notes.visible = false
    for (const o of Object.values(food)) o.visible = false
    for (const h of hands) {
      if (active === 'flag' && h.s === 1) agitar(h)
      else if (active === 'wheel') drive(h)
      else if (active === 'ayuda') push(h, action)
      else if (active === 'turista' && h.s === 1) point(h, action)
      else if (active === 'buy' && h.s < 0 && action.t - action.duration < 1.175) pay(h, action)
      else if (active === 'buy' && action.t - action.duration < PAY - 0.02) idle(h)
      else if ((active === 'buy' || active === 'use' || labels[active]) && h.s === 1)
        carry(h, action?.food || held)
      else idle(h, walkAmp * h.s * sin(phase))
    }
    // Separate pass avoids appearing in vehicle mirrors, shadows and rain.
    // The real depth buffer is preserved for the rim and tailgate contacts.
    const auto = renderer.autoClear,
      resetInfo = renderer.info.autoReset
    renderer.autoClear = false
    renderer.info.autoReset = false
    if (!worldDepth) renderer.clearDepth()
    renderer.render(layer, eye)
    renderer.info.autoReset = resetInfo
    renderer.autoClear = auto
  }
  return {
    tick,
    draw,
    take,
    lean,
    consume,
    reset,
    ready,
    stow() {
      if (!ready()) return ''
      const item = held
      finish()
      hidePrompt()
      return item
    },
    unpack(kind) {
      if (
        !labels[kind] ||
        held ||
        action ||
        waving() ||
        p.shared ||
        p.drive ||
        p.change ||
        p.ride ||
        p.transit
      )
        return false
      if (!food[kind]) {
        food[kind] = merienda(kind)
        layer.add(food[kind])
      }
      food[kind].userData.consumo(0)
      held = kind
      return true
    },
    get carrying() {
      return !!held || action?.kind === 'buy' || action?.kind === 'use'
    },
    get busy() {
      return !!action
    },
    get blockingEvent() {
      return !!action && action.kind !== 'ayuda'
    },
    get locked() {
      return action?.kind === 'buy' || action?.kind === 'turista'
    },
    get status() {
      return {
        mode,
        held,
        action: action?.kind,
        t: action?.t,
        order: action?.kind === 'buy' ? action.t - action.duration : null,
        notes: notes.visible,
        positions: hands.map((h) => h.palm.position.toArray()),
      }
    },
  }
}
