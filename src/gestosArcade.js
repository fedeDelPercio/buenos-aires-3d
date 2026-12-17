import { T, camera, renderer, clamp, u } from './engine.js'
import { arms } from './manos.js'
import { handProp } from './utileriaArcade.js'

const { PI, sin, cos } = Math
const V = (...v) => new T.Vector3(...v)
const ease = (time, start, end) => {
  const t = clamp((time - start) / (end - start))
  return t * t * (3 - 2 * t)
}

// Local Y runs up the wrist, Z is the back of the hand. Keep the forearm
// aligned while the hand rolls from a raised guard into the extension.
function fist() {
  const axis = V(), back = V(), across = V(), basis = new T.Matrix4()
  const pos = V(), elbow = V(), rot = new T.Quaternion()
  return (hand, phase, side, breath, gait, narrow, depth) => {
    const s = hand.s
    const t = side === s ? phase : 0
    const wind = ease(t, 0, 0.12) * (1 - ease(t, 0.12, 0.28))
    const extension = ease(t, 0.09, 0.36) * (1 - ease(t, 0.39, 0.98))
    const roll = ease(t, 0.12, 0.38) * (1 - ease(t, 0.41, 0.89))
    const arc = sin(extension * PI)
    const other = side === s ? 0 : ease(phase, 0.05, 0.34) * (1 - ease(phase, 0.4, 1))
    const rest = 1 - extension
    pos.set(
      (s * (0.17 + 0.017 * wind - 0.147 * extension - 0.015 * other + 0.012 * arc) + rest * gait * 0.008) * narrow,
      -0.13 + 0.112 * extension - 0.01 * wind + 0.019 * other + 0.011 * arc + rest * (0.005 * breath + s * (0.007 * gait - 0.006)),
      -0.33 - 0.3 * extension + rest * (0.011 * s + 0.008 * gait * s) + 0.018 * wind - depth,
    )
    axis.set(-s * narrow * (0.26 + 0.16 * extension), 0.62 - 0.32 * extension, -0.71 - 0.15 * extension).normalize()
    back.set(s * (0.9 - 0.71 * roll), 0.07 + 0.89 * roll, -0.49 + 0.6 * roll)
    across.crossVectors(axis, back).normalize()
    rot.setFromRotationMatrix(basis.makeBasis(across, axis, back.crossVectors(across, axis)))
    elbow.copy(pos).addScaledVector(axis, -0.65)
    hand.put('fist', pos, rot, elbow)
  }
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
  const drawFist = fist()
  const blade = handProp('blade')
  blade.position.set(-0.01, 0.017, -0.034)
  blade.rotation.set(0, -0.12, PI / 2, 'ZYX')
  const orb = handProp('orb')
  orb.rotation.set(-PI / 2 + 0.16, PI - 0.34, 0.13)
  orb.position.set(-0.007, 0.011, -0.061)
  hands[1].palm.add(blade, orb)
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
    blade.visible = kind === 'blade'
    // At contact the world model takes over. Bring the next one up from
    // below the frame so a miniature copy never appears between the fingers.
    orb.visible = kind === 'orb' && !empty && (t < 0.4 || t > 0.81)
    for (const hand of hands) {
      const s = hand.s
      if (kind === 'punch') {
        drawFist(hand, t, side, breath, gait, narrow, depth)
        continue
      }
      let pose = 'wheel'
      let x = s * (0.195 + 0.009 * breath + 0.013 * reach),
        y = -0.147 - 0.025 * reach,
        z = -0.354
      let rx = -0.88,
        ry = 0.39 * s,
        rz = -0.66 * s
      if (s > 0 && kind === 'blade') {
        const swing = ease(t, 0.2, 0.61) * (1 - ease(t, 0.63, 1))
        x = 0.195 + 0.074 * wind - 0.315 * swing
        y = -0.168 + 0.049 * wind + 0.102 * reach - 0.103 * swing
        z -= 0.211 * reach
        rx = -0.82 - 0.39 * reach - 0.68 * swing
        ry = 0.12 + 0.52 * reach
        rz = -1.28 - 0.46 * wind + 1.24 * swing
      } else if (s > 0 && kind === 'orb' && (!empty || t > 0)) {
        pose = t > 0.38 && t < 0.79 ? 'push' : 'cafe'
        x = 0.162 + 0.06 * wind - 0.1 * reach
        y = -0.168 - 0.026 * wind + 0.113 * reach - 0.068 * release * (1 - recover)
        y -= 0.27 * ease(t, 0.53, 0.79) * (1 - ease(t, 0.82, 1))
        z = -0.356 + 0.053 * wind - 0.22 * reach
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
      if (pose === 'wheel' && (kind !== 'blade' || s < 0)) pose = 'fist'
      hand.put(pose, pos, rot, elbow)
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
