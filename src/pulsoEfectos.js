import { T, scene, camera, clamp, u } from './engine.js'
import { streetAudio } from './audio.js'
const v = () => new T.Vector3(),
  up = new T.Vector3(0, 0, 1)
const rand = Math.random
let noise
// Synthesized layers. Every cue uses the same master and mute as street ambience.
export function cue(type, slot = 0, pos = null) {
  const { ctx, out, enabled } = streetAudio()
  if (!enabled || !ctx || ctx.state !== 'running' || !out) return
  const t = ctx.currentTime + 0.003
  let dst = out,
    vol = 0.79
  if (pos) {
    const rel = v().subVectors(pos, camera.position),
      d = rel.length()
    if (d > 112) return
    vol *= 1 / (1 + d * 0.065)
    dst = ctx.createStereoPanner()
    dst.pan.value = clamp(
      rel.normalize().dot(new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)),
      -1,
      1,
    )
    dst.connect(out)
  }
  function sound(kind, f, g, l, volume, delay = 0, q = 0.67) {
    const start = t + delay,
      stop = start + l
    const a = ctx.createGain()
    a.gain.setValueAtTime(0.0001, start)
    a.gain.exponentialRampToValueAtTime(volume * vol, start + Math.min(0.005, l * 0.15))
    a.gain.exponentialRampToValueAtTime(0.0001, stop)
    a.connect(dst)
    let src, osc
    if (kind === 'bandpass' || kind === 'lowpass' || kind === 'highpass') {
      if (!noise || noise.sampleRate !== ctx.sampleRate) {
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1
      }
      src = ctx.createBufferSource()
      src.buffer = noise
      osc = ctx.createBiquadFilter()
      osc.type = kind
      osc.Q.value = q
      src.connect(osc)
    } else {
      src = osc = ctx.createOscillator()
      osc.type = kind
    }
    osc.frequency.setValueAtTime(f, start)
    osc.frequency.exponentialRampToValueAtTime(g, stop)
    osc.connect(a)
    if (src === osc) src.start(start)
    else src.start(start, rand() * 0.12)
    src.stop(stop + 0.005)
  }
  if (type === 'alarm') {
    sound('triangle', 206, 332, 1.65, 0.17)
    sound('sine', 205, 323, 1.93, 0.11, 0.092)
    sound('lowpass', 310, 54, 0.8, 0.46)
    sound('sine', 75, 28, 1.6, 0.43)
  } else if (type === 'heart') {
    sound('sine', 88, 37, 0.22, 0.23)
    sound('sine', 78, 29, 0.23, 0.17, 0.16)
  } else if (type === 'growl' || type === 'snarl') {
    const f = rand() * 28 + (type === 'snarl' ? 80 : 49)
    sound('bandpass', f * 9, f * 3, 0.82, 0.38, 0, 2)
    sound('sawtooth', f * 1.36, f, 0.58, 0.063, 0.06)
    sound('triangle', f * 2.14, f * 1.35, 0.78, 0.17, 0.055)
    sound('lowpass', f * 15, f * 3, 0.51, 0.39, 0.12)
    if (type === 'snarl') sound('highpass', 1870, 466, 0.26, 0.11, 0.16)
  } else if (type === 'punch' || type === 'blade') {
    sound('bandpass', type === 'punch' ? 540 : 2200, 130, 0.21, 0.36)
    if (type === 'blade') sound('triangle', 760, 160, 0.25, 0.07)
  } else if (type === 'bump') {
    sound('lowpass', 690, 80, 0.16, 0.41)
    sound('sine', 138, 46, 0.16, 0.23)
  } else if (type === 'fire') {
    const k = [1, 0.76, 1.46][slot] * (0.976 + rand() * 0.048)
    sound('bandpass', 4400 * k, 345, 0.136, 0.59)
    sound('lowpass', 1950 * k, 65, slot === 0 ? 0.32 : 0.64, 0.69)
    sound('sine', 196 * k, 33, slot === 1 ? 0.45 : 0.28, 0.36)
    sound('highpass', 5300, 2180, 0.061, 0.23, 0.004)
    sound('lowpass', [2420, 1490, 2900][slot], 145, [0.22, 0.38, 0.42][slot], 0.46, 0.009)
    if (slot === 2) sound('bandpass', 2740, 479, 0.38, 0.23, 0.113, 1.2)
    if (slot === 1) sound('bandpass', 1120, 335, 0.48, 0.47, 0.033)
    sound('bandpass', 2340, 377, 0.45, 0.134, 0.094 + rand() * 0.02)
    sound('lowpass', 610, 96, 0.64, 0.122, 0.225)
  } else if (type === 'launch') {
    sound('triangle', 320, 860, 0.29, 0.107)
    sound('bandpass', 1500, 405, 0.34, 0.21)
  } else if (type === 'explode') {
    sound('lowpass', 2500, 80, 0.76, 0.83)
    sound('bandpass', 4800, 230, 0.52, 0.47, 0.018)
    sound('sine', 137, 24, 0.57, 0.52)
    sound('sine', 1100, 148, 0.36, 0.084, 0.022)
  } else if (type === 'hit' || type === 'kill') {
    sound('highpass', 3250, 700, 0.091, 0.083)
    sound('sine', type === 'kill' ? 1340 : 920, 480, 0.121, 0.085)
    if (type === 'kill') sound('sine', 1650, 1350, 0.214, 0.086, 0.048)
  } else if (type === 'damage') {
    sound('triangle', 145, 49, 0.365, 0.31)
    sound('lowpass', 837, 80, 0.298, 0.52)
  } else if (['wave', 'won', 'lost', 'energy'].includes(type)) {
    const seq = {
      wave: [392, 587],
      won: [392, 494, 587, 784, 988],
      lost: [349, 330, 262, 196],
      energy: [660, 880],
    }[type]
    seq.forEach((n, i) => sound('sine', n, n, 0.43, 0.128, 0.118 * i))
  } else if (type === 'impact') {
    sound('bandpass', slot === 2 ? 4020 : 2760, 780, 0.23, 0.34, 0.045)
    sound('highpass', 4720, 1500, 0.113, 0.125, 0.092)
  } else {
    const f = { open: 2400, remove: 1160, insert: 3200, charge: 1610, switch: 802, ready: 2210 }[type] || 980
    sound('bandpass', f * 1.65, f * 0.51, 0.16, 0.22)
    sound('bandpass', f * 0.85, f * 0.5, 0.095, 0.31, 0.057, 1.5)
    sound('triangle', f * 0.17, 71, 0.084, 0.093, 0.051)
    if (type === 'charge') sound('sine', 345, 1200, 0.29, 0.07, 0.014)
  }
}
function attach(mesh) {
  mesh.layers.set(1)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 9
  scene.add(mesh)
  return mesh
}
// One line buffer for pulses and sparks, one instanced pool for fading surface marks.
export function efectosPulso() {
  const capacity = 720,
    arr = new Float32Array(capacity * 6),
    tint = new Float32Array(capacity * 6)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(arr, 3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('color', new T.BufferAttribute(tint, 3).setUsage(T.DynamicDrawUsage))
  const lines = attach(
    new T.LineSegments(
      g,
      new T.LineBasicMaterial({
        vertexColors: true,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  const dot = document.createElement('canvas')
  dot.width = dot.height = 128
  const c = dot.getContext('2d')
  const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, k] of [
    [0, 1],
    [0.18, 0.93],
    [0.32, 0.49],
    [0.54, 0.23],
    [1, 0],
  ])
    gr.addColorStop(x, 'rgba(255,255,255,' + k + ')')
  c.fillStyle = gr
  c.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(dot)
  const flash = attach(
    new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      56,
    ),
  )
  const marks = attach(
    new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.81,
        depthWrite: false,
        premultipliedAlpha: true,
        blending: T.MultiplyBlending,
        polygonOffset: true,
        polygonOffsetUnits: -2,
        polygonOffsetFactor: -1,
      }),
      72,
    ),
  )
  let dirty = false
  const particles = [],
    glows = [],
    stains = []
  const obj = new T.Object3D(),
    col = new T.Color(),
    tip = v(),
    white = new T.Color(1, 1, 1)
  function stroke(from, to, color, t, vel, life) {
    if (particles.length === capacity) particles.shift()
    particles.push({ from, to, color, t, vel, life: life || t })
  }
  function illuminate(pt, color, strength) {
    u.pulsoLuz.value.set(pt.x, pt.y, pt.z, strength)
    u.pulsoTinte.value.set(color.r, color.g, color.b)
  }
  function beam(origin, point, hex, kind, normal, light = false) {
    dirty = true
    const color = new T.Color(kind === 'drone' ? hex : 0xffc38c)
    if (!light || u.pulsoLuz.value.w < 0.34) illuminate(origin, color, light ? 0.69 : 1.62)
    if (kind === 'civil') return
    // The short trail dissipates near the point of origin. Only drones retain the full light streak.
    if (kind === 'drone') stroke(origin, point, color, 0.064)
    else if (!light)
      stroke(
        origin,
        origin.clone().lerp(point, Math.min(0.18, 1.6 / Math.max(1, origin.distanceTo(point)))),
        new T.Color(0.21, 0.138, 0.074),
        0.039,
      )
    if (!kind) return
    if (glows.length >= 56) glows.shift()
    glows.push({ point, color, t: 0.165 })
    if (kind !== 'metal' && kind !== 'drone' && normal) {
      if (stains.length >= 72) stains.shift()
      stains.push({
        point: point.clone().addScaledVector(normal, 0.006),
        normal,
        t: 6.4,
        size: light ? 0.125 : 0.224,
      })
    }
    for (let i = 0; i < (light ? 4 : 13); i++) {
      const dir = v().randomDirection()
      if (normal && dir.dot(normal) < 0) dir.reflect(normal)
      dir.multiplyScalar(2 + rand() * 6.6)
      stroke(
        point.clone(),
        point.clone().addScaledVector(dir, 0.014),
        i % 3 ? color : new T.Color(0xffbf76),
        0.14 + rand() * 0.34,
        dir,
      )
    }
  }
  function tick(dt) {
    dirty = false
    u.pulsoLuz.value.w = Math.max(0, u.pulsoLuz.value.w - dt * 12.7)
    let n = 0
    for (let i = particles.length - 1; i >= 0; i--) {
      const o = particles[i]
      if ((o.t -= dt) <= 0) {
        particles.splice(i, 1)
        continue
      }
      const k = o.t / o.life
      if (o.vel) {
        o.vel.y -= dt * 13
        o.from.addScaledVector(o.vel, dt)
        o.to.copy(o.from).addScaledVector(o.vel, 0.024 * k)
      }
      o.from.toArray(arr, n)
      o.to.toArray(arr, n + 3)
      col
        .copy(o.color)
        .multiplyScalar(k * (o.vel ? 0.36 : 0.57))
        .toArray(tint, n)
      col
        .copy(o.color)
        .lerp(white, 0.46)
        .multiplyScalar(k * 1.46)
        .toArray(tint, n + 3)
      n += 6
    }
    g.setDrawRange(0, n / 3)
    lines.visible = n > 0
    if (n) g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
    for (const mesh of [marks, flash]) {
      const mark = mesh === marks,
        pool = mark ? stains : glows
      let index = 0
      for (let i = pool.length - 1; i >= 0; i--) {
        const o = pool[i]
        if ((o.t -= dt) <= 0) {
          pool.splice(i, 1)
          continue
        }
        obj.position.copy(o.point)
        if (mark) {
          obj.quaternion.setFromUnitVectors(up, o.normal)
          col.copy(white).multiplyScalar(1 - 0.94 * clamp(o.t / 2))
          obj.scale.setScalar(o.size)
        } else {
          obj.quaternion.copy(camera.quaternion)
          obj.position.lerp(camera.position, 0.001)
          col.copy(o.color).multiplyScalar(o.t * 11)
          obj.scale.setScalar(0.22 + o.t * 4)
        }
        obj.updateMatrix()
        mesh.setMatrixAt(index, obj.matrix)
        mesh.setColorAt(index++, col)
      }
      mesh.count = index
      mesh.visible = index > 0
      if (index) mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = true
    }
  }
  function clear() {
    u.pulsoLuz.value.w = 0
    particles.length = stains.length = glows.length = 0
    tick(0)
  }
  return {
    beam,
    tick,
    clear,
    get dirty() {
      return dirty
    },
  }
}
