import { T, scene, u } from './engine.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { palette } from './pulsoModelo.js'

// World LOD of the three first-person emitters. Share the silhouette, enamel,
// glow, length and grip anchors. Body and removable cell each use one draw.
const prototypes = []
const emitters = new WeakMap()
const dark = 0x161819,
  alloy = 0x4b4b48,
  bright = 0x8c8b81
const { sin, cos, exp, PI } = Math
const clamp = (x, a = 0, b = 1) => (Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : a)
const mix = (a, b, t) => a + (b - a) * t
function ease(x, a, b) {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
let finish
function surface() {
  return (finish ??= new T.ShaderMaterial({
    uniforms: { day: u.day, sun: u.sun, haze: u.haze, time: u.time },
    vertexShader: `
      attribute vec4 paint;
      uniform float day,time;
      uniform vec3 sun,haze;
      varying vec3 tint;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        vec3 n=normalize(mat3(modelMatrix)*normal);
        vec3 eye=normalize(cameraPosition-p.xyz);
        float rim=1.-max(0.,dot(eye,n));
        float glint=pow(max(0.,dot(reflect(-eye,n),sun)),16.);
        float light=(.4+.32*day+.12*n.y)+max(0.,dot(sun,n))*.39*day;
        vec3 c=paint.rgb*light+haze*(.04+.09*rim*rim)+.37*glint*day;
        c=mix(c,paint.rgb*(1.08+.08*sin(time*4.5)),paint.w);
        tint=mix(c,haze,smoothstep(39.,125.,distance(p.xyz,cameraPosition)));
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `varying vec3 tint;
      void main(){gl_FragColor=vec4(tint,1.);}`,
  }))
}

function parts() {
  const xyz = [],
    norm = [],
    rgba = [],
    indices = []
  function piece(g, c, x, y, z, lit, rx = 0, rz = 0) {
    const offset = xyz.length / 3
    if (rx) g.rotateX(rx)
    if (rz) g.rotateZ(rz)
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      xyz.push((x + p.getX(i)) * 0.001, (y + p.getY(i)) * 0.001, (z + p.getZ(i)) * 0.001)
      norm.push(n.getX(i), n.getY(i), n.getZ(i))
      rgba.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, lit ? 1 : 0)
    }
    if (g.index) for (const i of g.index.array) indices.push(i + offset)
    else for (let i = 0; i < p.count; i++) indices.push(i + offset)
    g.dispose()
  }
  function plate(c, x, y, z, w, h, d, r = 0, lit = false, rx = 0) {
    piece(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, lit, rx)
  }
  function cylinder(c, x, y, z, r, d, lit = false, side = false) {
    piece(new T.CylinderGeometry(r, r, d, 12), c, x, y, z, lit, side ? 0 : PI / 2, side ? -PI / 2 : 0)
  }
  function bake() {
    const geo = new T.BufferGeometry()
    for (const [key, array, size] of [
      ['position', xyz, 3],
      ['normal', norm, 3],
      ['paint', rgba, 4],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(array, size))
    geo.setIndex(indices)
    return new T.Mesh(geo, surface())
  }
  return { plate, cylinder, piece, bake }
}

function build(slot) {
  const spec = palette[slot],
    l = -spec.l,
    led = spec.color,
    enamel = spec.enamel
  const frame = parts(),
    cell = parts()
  const { plate: box, cylinder: disc } = frame
  box(dark, 0, 0, -6, 87, 80, 216, 11)
  box(enamel, 0, 6, -56, 92, 63, 103, 7)
  box(alloy, 0, 1, -110, 76, 65, 25, 6)
  box(dark, 0, 8, -123, 58, 38, 4)
  box(led, slot === 0 ? 12 : slot === 1 ? 0 : -10, 11, -126, 18, 6, 3, 0, true)
  for (const z of [-40, -spec.support]) {
    const yaw = z > 0 ? [-0.23, 0.08, -0.31][slot] : [0.23, 0.29, 0.32][slot]
    box(dark, 0, -77, z, 43, z > 0 ? 98 : 111, 54, 7, false, yaw)
    for (let i = 0; i < 4; i++)
      box(alloy, 0, -53 - 17 * i, z + (24 - 17 * i) * sin(yaw), 45, 4, 55, 0, false, yaw)
    box(enamel, 0, -127, z - 50 * sin(yaw), 47, 11, 58, 0, false, yaw)
  }
  if (slot === 0) box(dark, 0, -68, 73, 54, 73, 59, 0, false, -0.14)
  else if (slot === 1) {
    box(alloy, 0, -80, 102, 40, 98, 19, 0, false, 0.51)
    box(dark, 0, -114, 137, 43, 16, 96, 0, false, -0.15)
  } else {
    box(enamel, 0, -63, 303, 53, 97, 20, 0, false, -0.98)
    box(alloy, 0, -45, 190, 62, 34, 157)
  }
  for (const s of [-1, 1]) {
    box(dark, s * 47, 4, -53, 4, 34, 89)
    box(alloy, s * 50, 10, -48, 3, 5, 56)
    for (let i = 0; i < 3; i++) box(bright, s * 50, -2, -74 + 8 * i, 3, 9, 3)
  }
  // Distinct profiles stay legible even with the distant pedestrian mesh.
  if (slot === 0) {
    box(enamel, 0, 0, 223, 89, 81, 275, 12)
    box(alloy, 0, 0, 116, 98, 89, 47, 7)
    disc(dark, 0, 2, 383, 33, 69)
    for (const z of [364, 389, 411]) disc(z === 389 ? dark : alloy, 0, 2, z, 36, 7)
    disc(0x494338, 0, 2, l - 3, 18, 5)
  } else if (slot === 1) {
    box(dark, 0, 0, 176, 140, 88, 206, 10)
    for (const s of [-1, 1]) {
      const x = 38 * s
      box(enamel, x, 0, 188, 76, 93, 241, 15)
      disc(alloy, x, 1, 325, 37, 64)
      disc(0x73593d, x, 1, 323, 34, 8)
      disc(dark, x, 1, l - 9, 39, 17)
      disc(0x514637, x, 1, l, 23, 3)
      box(dark, x, 49, 198, 20, 8, 124)
    }
  } else {
    box(alloy, 0, 0, 218, 81, 77, 268, 11)
    disc(enamel, 0, 0, 343, 46, 23)
    disc(dark, 0, 0, 351, 47, 6)
    box(enamel, 0, 0, 485, 77, 63, 248, 8)
    for (const s of [-1, 1]) {
      box(dark, s * 28, 0, 481, 24, 48, 277, 7)
      box(alloy, s * 15, 1, 470, 4, 10, 234)
      box(bright, s * 29, 23, 472, 14, 5, 209)
      for (let j = 0; j < 5; j++) box(j === 4 ? enamel : alloy, s * 28, 0, 381 + 48 * j, 31, 57, 13)
    }
    disc(0x766550, 0, 0, 484, 5, 260)
  }
  const x = slot === 1 ? 76 : 45
  for (const s of [-1, 1]) {
    box(dark, s * x, 2, 224, 5, 32, 165)
    box(dark, s * (x + 3), 5, 224, 2, 9, 142)
    for (let j = 0; j < 7; j++) box(alloy, s * (x + 6), 1, 161 + 20 * j, 7, 38, 8, 0, false, -0.37)
  }
  box(dark, 0, 53, -15, 58, 22, 111)
  if (slot === 0) {
    box(dark, 0, 62, -33, 80, 13, 46)
    for (const s of [-1, 1]) {
      box(dark, s * 35, spec.y - 3, -37, 10, 63, 32)
      box(enamel, s * 38, spec.y - 1, -32, 8, 32, 23)
      box(alloy, s * 35, spec.y - 12, -54, 4, 8, 2)
      frame.piece(new T.BoxGeometry(10, 22, 32), dark, s * 29, spec.y + 27, -37, false, 0, s * 0.72)
    }
    box(dark, 0, spec.y + 34, -37, 53, 9, 32)
  } else if (slot === 1) {
    for (const s of [-1, 1]) box(enamel, s * 38, 73, -29, 18, 29, 49)
    for (let j = 0; j < 3; j++)
      frame.piece(
        new T.TorusGeometry(38, 6, 5, 18).scale(1, 1, 1.5),
        j === 1 ? enamel : dark,
        0,
        spec.y,
        -17 - j * 15,
      )
  } else {
    for (const s of [-1, 1]) box(dark, 0, 67, -10 + s * 53, 36, 38, 21)
    disc(dark, 0, spec.y, 0, 33, 174)
    for (const s of [-1, 1]) {
      disc(alloy, 0, spec.y, s * 76, 40, 33)
      disc(0x23505d, 0, spec.y, s * 93, 30, 3)
      disc(led, 0, spec.y, s * 95, 3, 2, true)
    }
    disc(enamel, 0, spec.y, 66, 41, 5)
  }
  box(dark, 46, 0, 40, 14, 76, 77, 7)
  cell.plate(dark, 0, 0, 0, 26, 68, 67, 6)
  cell.plate(enamel, 14, 0, 0, 16, 64, 64, 5)
  cell.plate(alloy, 20, 0, 0, 8, 45, 59)
  cell.plate(dark, 23, 0, 0, 3, 38, 54)
  for (let j = 0; j < 4; j++) cell.plate(led, 22, 25, -14 + j * 8, 3, 3, 4, 0, true)
  cell.cylinder(alloy, 26, 0, 8, 11.5, 6, false, true)
  const root = new T.Group()
  root.name = 'SUR · ' + spec.name
  const flash = new T.Mesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: led }))
  flash.position.z = l * 0.001 + 0.024
  root.add(frame.bake(), cell.bake(), flash)
  for (const m of root.children) m.layers.set(1)
  return root
}

// The two glowing props share one baked mesh per style across the whole room.
// Unarmed players only need the avatar's two IK targets and the effect anchor.
const gestures = []
function gestureModel(mode) {
  const root = new T.Group()
  root.name = ['', 'Puños', 'Cristal', 'Orbe'][mode]
  root.add(new T.Object3D())
  if (mode === 1) return root
  const shape = parts()
  if (mode === 2) {
    shape.piece(new T.CylinderGeometry(15, 15, 138, 12), dark, 0, 0, 0)
    for (const y of [-61, 55, 67])
      shape.piece(new T.CylinderGeometry(22, 17, 9, 12), y === 55 ? alloy : 0x72faff, 0, y, 0, y !== 55)
    const gem = new T.OctahedronGeometry(1).scale(11, 131, 24)
    const p = gem.attributes.position
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i)
      p.setY(i, h > 0 ? 163 : h < 0 ? -41 : 0)
      if (h > 0) p.setZ(i, 13)
    }
    gem.computeVertexNormals()
    shape.piece(gem, 0x2699e8, 0, 101, 0, true)
    shape.piece(new T.CylinderGeometry(1.1, 2.1, 164, 6), 0x95ffff, 0, 182, 18, true, -0.066)
  } else {
    shape.piece(new T.IcosahedronGeometry(44, 1), 0x1673bb, 0, 0, 0, true)
    for (const [r, tilt] of [
      [48, 0.66],
      [52, -1.14],
    ]) {
      shape.piece(new T.TorusGeometry(r, 4, 5, 24), dark, 0, 0, 0, false, tilt)
      shape.piece(new T.TorusGeometry(r + 3, 1.6, 5, 24), 0x72ffff, 0, 0, 0, true, tilt)
    }
  }
  const mesh = shape.bake()
  mesh.layers.set(1)
  root.add(mesh)
  return root
}

function remoteGesture(rig, actor, empty) {
  const { root, arcade, time, pitch, seq } = rig
  const [anchor, prop] = root.children
  const t = clamp((time - rig.fired) / (arcade === 1 ? 0.34 : 0.53))
  const extend = ease(t, 0, 0.2) * (1 - ease(t, 0.24, 0.97))
  const blade = arcade === 2,
    orb = arcade === 3
  const useLeft = arcade === 1 && seq % 2 === 0
  const cross = blade ? ease(t, 0.12, 0.51) * (1 - ease(t, 0.55, 1)) : 0
  const stride = actor.phase,
    walk = clamp(actor.walk)
  const sway = sin(time * 2.65) * 0.009 + walk * sin(stride) * 0.014
  // Express pitch around the shoulders, so looking up and down does not
  // stretch the arm or detach a moving effect from the hand.
  const pitchArm = clamp(pitch, -1.12, 1.12) * (0.32 + 0.68 * extend)
  function hand(out, side, reach) {
    const right = side < 0
    const low = right && (orb || blade)
    const dx = side * ((low ? 0.228 : 0.147) - 0.093 * reach) + (right ? 0.194 * cross : 0)
    const y = mix(low ? -0.17 : 0.06, 0.055, reach) + sway * side - (right ? 0.115 * cross : 0)
    const z = mix(right && orb ? 0.361 : 0.28, blade ? 0.441 : 0.548, reach)
    out[0] = dx
    out[1] = 1.371 + y * cos(pitchArm) + z * sin(pitchArm)
    out[2] = z * cos(pitchArm) - y * sin(pitchArm)
    return out
  }
  actor.right = hand(rig.right, -1, useLeft ? 0 : extend)
  actor.left = hand(rig.left, 1, useLeft ? extend : 0)
  anchor.position.fromArray(useLeft ? actor.left : actor.right)
  if (blade) {
    prop.position.copy(anchor.position)
    prop.rotation.set(0.71 - pitchArm + 0.61 * extend, 0.15 + cross, -0.22 - 1.32 * cross, 'YXZ')
    anchor.position.add(at.set(0, 0.26, 0).applyQuaternion(prop.quaternion))
  } else if (orb) {
    anchor.position.y += 0.094 + 0.006 * sin(time * 3.4)
    prop.visible = !empty && t > 0.73
    prop.scale.setScalar(ease(t, 0.73, 1))
    prop.position.copy(anchor.position)
    prop.rotation.set(0.7 * time, 1.28 * time, 0.43)
  }
  const yaw = actor.a - 0.058 * walk * sin(stride)
  root.quaternion.setFromAxisAngle(up, yaw)
  root.position
    .set(0.021 * walk * cos(stride), walk * (0.016 * cos(stride * 2) - 0.014), 0)
    .applyAxisAngle(up, yaw)
  root.position.add(at.set(actor.x, 0.049 + actor.platform, actor.z))
  return true
}

export function quitarPulso(peer) {
  const rig = peer.pulseRig
  if (!rig) return
  emitters.delete(rig.owner)
  rig.root.removeFromParent()
  peer.pulseRig = null
}

// Read the final pose, including the gait, so the world-space effect starts on
// the active emitter even when another player is moving or looking up.
export function origenRemoto(q) {
  const flash = emitters.get(q)
  return flash ? flash.getWorldPosition(new T.Vector3()) : null
}

const at = new T.Vector3(),
  pose = new T.Quaternion(),
  rot = new T.Euler()
const up = new T.Vector3(0, 1, 0)
export function pulsoRemoto(peer, q, actor, time) {
  const data = q.pulse
  const slot = data?.slot
  if (
    !Number.isInteger(slot) ||
    !palette[slot] ||
    actor.seat ||
    q.seated ||
    Math.hypot(q.x - peer.player.x, q.z - peer.player.z) >= 95
  ) {
    quitarPulso(peer)
    return false
  }
  const pitch = Number.isFinite(data.pitch) ? clamp(data.pitch, -1.5, 1.5) : 0
  const aim = clamp(data.aim),
    phase = clamp(data.reload)
  const seq = Number.isSafeInteger(data.seq) ? data.seq : 0
  const arcade = Number.isInteger(data.arcade) && data.arcade >= 1 && data.arcade <= 3 ? data.arcade : 0
  if (peer.pulseRig?.slot !== slot || peer.pulseRig.arcade !== arcade) {
    quitarPulso(peer)
    const model = arcade ? (gestures[arcade] ??= gestureModel(arcade)) : (prototypes[slot] ??= build(slot))
    const root = model.clone()
    scene.add(root)
    peer.pulseRig = { root, slot, arcade, pitch, aim, phase, seq, time, fired: -100, left: [], right: [] }
  }
  const rig = peer.pulseRig,
    { root } = rig,
    [, cell, flash] = root.children
  if (q !== rig.owner) {
    if (rig.owner) emitters.delete(rig.owner)
    rig.owner = q
    emitters.set(q, arcade ? root.children[0] : flash)
  }
  const dt = clamp(time - rig.time, 0, 0.12)
  const k = 1 - exp(-dt * 26)
  rig.time = time
  if (seq > rig.seq) rig.fired = time
  rig.seq = seq
  rig.pitch = mix(rig.pitch, pitch, k)
  if (arcade) return remoteGesture(rig, actor, data.empty)
  rig.aim = mix(rig.aim, aim, k)
  rig.phase = phase > 0 ? mix(rig.phase, phase, k) : 0
  const age = time - rig.fired
  const slide = clamp(age / 0.2),
    fall = 1 - slide
  const kick = (cos(slide * 4.65) * exp(-slide * 2.84) * fall + 0.37 * fall * fall) * [0.64, 1.28, 1.04][slot]
  const r = rig.phase
  const tilt = ease(r, 0, 0.22) * (1 - ease(r, 0.76, 1))
  const reach = ease(r, 0.035, 0.195) * (1 - ease(r, 0.8, 0.975))
  const out = ease(r, 0.21, 0.345) * (1 - ease(r, 0.66, 0.79))
  const down = ease(r, 0.31, 0.489) * (1 - ease(r, 0.514, 0.677))
  cell.position.set(0.054 + out * (0.091 + down * 0.047), out * 0.017 - down * 0.24, 0.04 - out * 0.077)
  cell.rotation.set(0, 0, 0.24 * out + 0.09 * down)
  flash.visible = age >= 0 && age < 0.07
  if (flash.visible) {
    flash.rotation.z = time * 43
    const size = (1 - age / 0.07) * (slot === 1 ? 0.101 : 0.068)
    flash.scale.set(size, size, size * 1.41)
  }
  const walk = clamp(actor.walk),
    stride = actor.phase
  const angle = rig.pitch * (1 - 0.68 * tilt) + 0.087 * kick - 0.13 * (1 - rig.aim) - 0.16 * tilt
  pose.setFromEuler(rot.set(-angle, -0.23 * tilt, 0.35 * tilt + 0.025 * sin(time * 1.69), 'YXZ'))
  const x = -0.12 + 0.064 * rig.aim + 0.037 * tilt
  const y =
    1.371 + 0.086 * rig.aim + 0.09 * sin(angle) - 0.038 * tilt + 0.012 * kick + 0.005 * sin(time * 2.37)
  const z = 0.268 - 0.034 * rig.aim - 0.031 * (1 - cos(angle)) - 0.034 * kick
  // Both wrists are in the same pre-gait coordinates as the pedestrian shader.
  function grip(tx, ty, tz, target) {
    at.set(tx, ty, tz).applyQuaternion(pose)
    return at.set(at.x + x, at.y + y, at.z + z).toArray(target)
  }
  actor.right = grip(-0.022, -0.076, -0.04, rig.right)
  actor.left = grip(
    mix(0.031, cell.position.x + 0.038, reach) + 0.051 * sin(reach * PI),
    mix(-0.078, cell.position.y - 0.004, reach) - 0.018 * sin(reach * PI),
    mix(-palette[slot].support * 0.001, cell.position.z - 0.007, reach),
    rig.left,
  )
  // The shader sways the full body around its vertical axis after solving IK.
  const yaw = actor.a - 0.058 * walk * sin(stride)
  root.quaternion.setFromAxisAngle(up, yaw).multiply(pose)
  root.position
    .set(x + 0.021 * walk * cos(stride), y + walk * (0.016 * cos(stride * 2) - 0.014), z)
    .applyAxisAngle(up, yaw)
  root.position.add(at.set(actor.x, 0.049 + actor.platform, actor.z))
  return true
}
