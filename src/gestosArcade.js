import { T, camera, renderer, clamp, u } from './engine.js'
import { arms } from './manos.js'

const { PI, sin, cos } = Math
const V = (...v) => new T.Vector3(...v)
const ease = (time, start, end) => {
  const t = clamp((time - start) / (end - start))
  return t * t * (3 - 2 * t)
}
function piece(group, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material)
  obj.position.set(x, y, z)
  group.add(obj)
  return obj
}

// The same hand is mirrored on both sides. Only compress the curled fingers,
// leaving the sleeve, wrist and dorsal knuckles in their original proportions.
function fist(hand) {
  hand.put('wheel', V(), new T.Quaternion(), V(0, 0, 1))
  const mesh = hand.palm.geometry.clone()
  const pos = mesh.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      z = pos.getZ(i)
    const curl = ease(-z, 0.01, 0.056)
    pos.setY(i, y - curl * 0.009)
    pos.setZ(i, z + curl * 0.019)
  }
  mesh.computeVertexNormals()
  return mesh
}

// A luminous faceted crystal with a moving light band. The profile and
// reflections are visible from both sides during the sweep across the view.
function crystal(palm, metal, light) {
  const root = new T.Group()
  palm.add(root)
  root.position.set(0, 0.017, -0.034)
  root.rotation.z = PI / 2
  root.scale.setScalar(0.001)
  const body = new T.MeshPhongMaterial({
    vertexColors: true,
    emissive: 0x044571,
    specular: 0xd0faff,
    shininess: 82,
    side: T.DoubleSide,
  })
  const rows = [
    [62, 0, 12, 7],
    [83, 1, 23, 9],
    [122, 2, 17, 6],
    [190, 4, 14, 5],
    [222, 1, 10, 4],
    [264, -13, 0.15, 0.1],
  ]
  const vertices = [],
    colors = [],
    indices = []
  for (const [y, x, radius, height] of rows) {
    const i = vertices.length / 3
    vertices.push(x - radius, y, 0, x, y, height, x + radius, y, 0, x, y, -height)
    for (const color of [0xb9ffff, 0x1271bd, 0x76eefa, 0x153997]) colors.push(...new T.Color(color).toArray())
    if (i)
      for (let j = 0; j < 4; j++) {
        const a = i + j,
          b = i + ((j + 1) % 4)
        indices.push(a - 4, a, b, a - 4, b, b - 4)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const flat = geo.toNonIndexed()
  flat.computeVertexNormals()
  piece(root, flat, body)
  const edges = rows.map(([y, x, r]) => V(x - r, y, 0))
  piece(root, new T.TubeGeometry(new T.CatmullRomCurve3(edges), 32, 1.35, 6), light)
  piece(root, new T.CylinderGeometry(14, 14, 130, 18), metal)
  for (const y of [-66, -58, 54, 63, 70]) {
    const ring = piece(
      root,
      new T.CylinderGeometry(y > 50 ? 24 : 16, 16, 7, 20),
      y === -58 || y === 63 ? light : metal,
      0,
      y,
    )
    ring.scale.z = 0.73
  }
  const band = piece(root, new T.TorusGeometry(22, 1, 6, 28), light)
  band.rotation.x = PI / 2
  return { root, band, body }
}

function pulseOrb(palm, metal, light) {
  const root = new T.Group(),
    core = new T.Group()
  palm.add(root)
  root.add(core)
  piece(
    core,
    new T.IcosahedronGeometry(0.043, 1),
    new T.MeshPhongMaterial({
      color: 0x20406b,
      emissive: 0x033850,
      specular: 0x79dcff,
      shininess: 65,
      flatShading: true,
    }),
  )
  const lines = new T.EdgesGeometry(new T.IcosahedronGeometry(0.044, 1))
  core.add(new T.LineSegments(lines, new T.LineBasicMaterial({ color: 0x73f8ff })))
  const rings = []
  for (const r of [0.048, 0.052]) {
    const ring = piece(root, new T.TorusGeometry(r, 0.0038, 8, 48), metal)
    piece(ring, new T.TorusGeometry(r + 0.0034, 0.0011, 6, 48), light)
    rings.push(ring)
  }
  return { root, core, rings }
}

export function gestosArcade() {
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(64, 1, 0.012, 4)
  const sky = new T.HemisphereLight(0xd3eaff, 0xc2a48a)
  const sun = new T.DirectionalLight(),
    rim = new T.DirectionalLight(0xbfdfff, 1.1)
  rim.position.set(1, 2, -4)
  scene.add(sky, sun, rim)
  const hands = arms(scene)
  const closed = fist(hands[1])
  const metal = new T.MeshPhongMaterial({ color: 0x263143, specular: 0x91c5da, shininess: 45 })
  const light = new T.MeshBasicMaterial({ color: 0x91ffff })
  const blade = crystal(hands[1].palm, metal, light)
  const orb = pulseOrb(hands[1].palm, metal, light)
  const warm = new T.Color(0xffb477),
    white = new T.Color(0xfff3db)
  const inverse = new T.Quaternion(),
    bounce = V(-0.4, 0.7, 0.6)
  const pos = V(),
    elbow = V(),
    rot = new T.Quaternion(),
    euler = new T.Euler()

  function draw({ kind, phase = 0, time = 0, walk = 0, day = 1, rain = 0, side = 1, empty = false }) {
    if (eye.aspect !== camera.aspect) {
      eye.aspect = camera.aspect
      eye.updateProjectionMatrix()
    }
    const narrow = clamp(eye.aspect / 1.05, 0.42, 1)
    const depth = 0.07 * (1 - narrow)
    sky.intensity = 0.69 + day * 0.76
    sun.position
      .copy(u.sun.value)
      .applyQuaternion(inverse.copy(camera.quaternion).invert())
      .lerp(bounce, 0.3 + rain * 0.5)
    sun.color
      .setHex(0x93afff)
      .lerp(white, day)
      .lerp(warm, u.gold.value * (1 - rain))
    sun.intensity = 0.62 + day * (2.75 - 1.5 * rain)
    rim.intensity = 0.84 + day
    const breath = sin(time * 1.8),
      gait = sin(time * 8) * walk
    const t = clamp(phase)
    const wind = ease(t, 0, 0.17) * (1 - ease(t, 0.17, 0.35))
    const reach = ease(t, 0.13, 0.36) * (1 - ease(t, 0.4, 0.97))
    const release = ease(t, 0.4, 0.53)
    const recover = ease(t, 0.52, 0.99)
    blade.root.visible = kind === 'blade'
    orb.root.visible = kind === 'orb' && !empty && (t < 0.53 || t > 0.81)
    if (blade.root.visible) {
      const pulse = (time * 0.7) % 1
      blade.band.position.y = 76 + 164 * pulse
      blade.band.scale.set(1 - 0.56 * pulse, 0.55 - 0.27 * pulse, 1)
      blade.body.emissiveIntensity = 0.8 + 0.15 * sin(time * 5) + reach
    }
    if (orb.root.visible) {
      const flight = release * (1 - recover)
      orb.root.position.set(0, 0.007 + 0.13 * flight, -0.109 + 0.005 * sin(time * 3.4))
      orb.root.scale.setScalar(1 - release + ease(t, 0.81, 1))
      orb.core.rotation.set(0.54 * time, 0.85 * time, 0.35)
      orb.rings[0].rotation.set(0.7, 0.93 * time, 0.18)
      orb.rings[1].rotation.set(1.43 + 0.42 * sin(time), -0.83 * time, -0.51)
    }
    for (const hand of hands) {
      const s = hand.s
      let pose = 'wheel'
      let x = s * (0.195 + 0.009 * breath + 0.013 * reach),
        y = -0.147 - 0.025 * reach,
        z = -0.354
      let rx = -0.88,
        ry = 0.39 * s,
        rz = -0.66 * s
      if (kind === 'punch' && s === side) {
        x = s * (0.195 + 0.035 * wind - 0.174 * reach)
        y = -0.147 - 0.023 * wind + 0.135 * reach
        z += 0.048 * wind - 0.312 * reach
        rx -= 0.55 * reach
        ry -= 0.25 * s * reach
        rz += 0.51 * s * reach
      } else if (s > 0 && kind === 'blade') {
        const swing = ease(t, 0.2, 0.61) * (1 - ease(t, 0.63, 1))
        x = 0.195 + 0.074 * wind - 0.315 * swing
        y = -0.168 + 0.049 * wind + 0.102 * reach - 0.103 * swing
        z -= 0.211 * reach
        rx = -0.82 - 0.39 * reach - 0.68 * swing
        ry = 0.12 + 0.52 * reach
        rz = -1.28 - 0.46 * wind + 1.24 * swing
      } else if (s > 0 && kind === 'orb' && (!empty || t > 0)) {
        pose = t > 0.38 && t < 0.79 ? 'push' : 'cafe'
        x = 0.18 + 0.06 * wind - 0.118 * reach
        y = -0.199 - 0.026 * wind + 0.113 * reach - 0.068 * release * (1 - recover)
        z = -0.399 + 0.053 * wind - 0.22 * reach
        rx = -1.44 - 0.1 * reach
        ry = PI - 0.2
        rz = 0.17
      }
      const idle = 1 - reach
      pos.set(
        (x + 0.009 * gait) * narrow,
        y + idle * (0.004 * breath + 0.009 * s * gait),
        z - depth + 0.011 * s * gait * idle,
      )
      rot.setFromEuler(euler.set(rx, ry, rz + 0.023 * gait, 'XYZ'))
      elbow.set(s * 0.275 * narrow, -0.375 + 0.119 * reach, -0.065)
      hand.put(pose, pos, rot, elbow)
      if (pose === 'wheel' && (kind !== 'blade' || s < 0)) hand.palm.geometry = closed
    }
    const clear = renderer.autoClear,
      info = renderer.info.autoReset
    try {
      renderer.autoClear = false
      renderer.info.autoReset = false
      renderer.clearDepth()
      renderer.render(scene, eye)
    } finally {
      renderer.autoClear = clear
      renderer.info.autoReset = info
    }
  }
  return { draw }
}
