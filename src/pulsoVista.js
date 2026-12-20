import { T, camera, renderer, clamp, mix, u } from './engine.js'
import { arms } from './manos.js'
import { acabados, modeloPulso, guantes } from './pulsoModelo.js'
const V = (...xs) => new T.Vector3(...xs)
const { PI, sin, cos } = Math
const ease = (x, a, b) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function texture(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'))
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}

// The full-screen lens is projected independently of the world's changing FOV.
// Clamp the outer edge of the square texture to preserve a circle at any aspect.
function prisma() {
  const tex = texture(1536, (c) => {
    c.translate(768, 768)
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 720)
    for (const [t, color] of [
      [0, '#00000000'],
      [0.64, '#00363807'],
      [0.82, '#07546d14'],
      [0.92, '#040e2636'],
      [0.963, '#161531af'],
      [0.974, '#0b2932dc'],
      [0.981, '#809092'],
      [0.985, '#273136'],
      [1, '#03070a'],
    ])
      grad.addColorStop(t, color)
    c.fillStyle = grad
    c.fillRect(-768, -768, 1536, 1536)
    const line = (x0, y0, x1, y1, tint, w = 2) => {
      c.beginPath()
      c.moveTo(x0, y0)
      c.lineTo(x1, y1)
      c.lineWidth = w
      c.strokeStyle = tint
      c.stroke()
    }
    const ring = (r, color, w = 2, start = 0, end = PI * 2) => {
      c.beginPath()
      c.arc(0, 0, r, start, end)
      c.strokeStyle = color
      c.lineWidth = w
      c.stroke()
    }
    ring(728, '#111a21', 19)
    ring(741, '#242b32', 3)
    ring(674, '#d6ffff4a', 2, 3.42, 4.87)
    ring(666, '#efcea229', 3, 0.9, 1.6)
    for (let i = 0; i < 180; i++) {
      c.save()
      c.rotate((i * PI) / 90)
      line(0, 718, 0, i % 5 === 0 ? 733 : 725, i % 15 === 0 ? '#abc4cd' : '#505866', i % 5 ? 1.3 : 3)
      if (i % 3 === 0) line(0, 689, 0, i % 15 ? 681 : 669, '#c7cdc48b', 2)
      c.restore()
    }
    for (let i = 0; i < 4; i++) {
      c.save()
      c.rotate((i * PI) / 2)
      line(22, 0, 654, 0, '#ffffff6b', 5)
      line(22, 0, 695, 0, '#141820', 2)
      line(437, 0, 691, 0, '#121820', 8)
      line(461, -1, 612, -1, '#f4ffffb0', 1.7)
      for (let n = 1; n < 11; n++) {
        const h = n % 5 === 0 ? 16 : n % 2 ? 6 : 10
        line(n * 38, -h, n * 38, h, '#121820', 2.5)
      }
      ring(43, '#10151d', 7, 0.29, 1.28)
      ring(43, '#d9a36b', 3.8, 0.29, 1.28)
      c.restore()
    }
    c.fillStyle = '#f2b46a'
    c.beginPath()
    c.arc(0, 0, 5.6, 0, PI * 2)
    c.fill()
    ring(6, '#012132', 2)
    c.fillStyle = '#ccc7b5'
    c.font = 'bold 19px monospace'
    c.textAlign = 'center'
    c.shadowColor = '#000'
    c.shadowBlur = 5
    c.fillText('P R I S M A    /    0 3', 0, -589)
  })
  const lens = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }),
  )
  lens.renderOrder = 100
  lens.position.z = -0.06
  lens.frustumCulled = false
  const shade = new T.Mesh(
    lens.geometry,
    new T.MeshBasicMaterial({ color: 0x040c13, transparent: true, depthWrite: false, depthTest: false }),
  )
  shade.renderOrder = 99
  shade.frustumCulled = false
  lens.add(shade)
  return {
    mesh: lens,
    update(t, eye) {
      const aspect = eye.aspect
      const y = 0.06 * Math.tan((eye.fov * PI) / 360)
      lens.visible = t > 0.001
      lens.scale.set(y * aspect, y, 1)
      lens.material.opacity = ease(t, 0.1, 0.8)
      shade.material.opacity = ease(t, 0, 0.49) * (1 - ease(t, 0.51, 1))
      shade.visible = shade.material.opacity > 0.001
      const rx = Math.max(aspect, 1),
        ry = Math.max(1 / aspect, 1)
      tex.repeat.set(rx, ry)
      tex.offset.set((1 - rx) * 0.5, (1 - ry) * 0.5)
    },
  }
}

function destello() {
  const tex = texture(256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 126)
    for (const [a, k] of [
      [0, 1],
      [0.08, 0.99],
      [0.19, 0.58],
      [0.39, 0.24],
      [0.75, 0.054],
      [1, 0],
    ])
      g.addColorStop(a, 'rgba(255,255,255,' + k + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  const group = new T.Group()
  group.name = 'destello'
  group.visible = false
  const add = () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map: tex, blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    )
    group.add(sprite)
    return sprite
  }
  const center = add(),
    aura = add(),
    streak = add()
  const glow = new T.PointLight(0xffffff, 0, 0.64, 2)
  group.add(glow)
  return {
    group,
    update(spec, flash, time) {
      group.visible = flash > 0.001
      if (!group.visible) return
      group.position.set(0, 0, spec.l - 17)
      const d = flash ** 1.4 * (1 + 0.18 * sin(time * 130))
      center.scale.setScalar(97 * d)
      aura.scale.setScalar(296 * d)
      streak.scale.set((193 + sin(time * 180) * 70) * d, 43 * d, 1)
      streak.material.rotation = 0.26 + 0.6 * sin(time * 81)
      for (const spr of [center, streak, aura]) spr.material.opacity = flash
      for (const obj of [streak.material, aura.material, glow]) obj.color.setHex(spec.color)
      glow.intensity = 0.081 * flash
      glow.position.set(-59, 42, 93)
    },
  }
}

export function vistaPulso() {
  const layer = new T.Scene(),
    eye = new T.PerspectiveCamera(64, 1, 0.012, 4)
  const ambient = new T.HemisphereLight(0xc4e2ff, 0xc6ac95, 1)
  const sun = new T.Color(0xfff1df)
  const sunset = new T.Color(0xff9357)
  const inverseView = new T.Quaternion()
  const bounce = V(-0.56, 0.86, 0.35)
  const empty = new T.Color(0xff5327)
  const key = new T.DirectionalLight(0xfff2dc, 2),
    rim = new T.DirectionalLight(0xa9cbff, 2.2)
  key.position.set(-2, 4, 2)
  rim.position.set(3, 3, -4)
  layer.add(ambient, key, rim)
  const materials = acabados(),
    hands = arms(layer),
    models = []
  guantes(hands, materials)
  layer.environment = materials.city
  const scope = prisma(),
    burst = destello()
  layer.add(scope.mesh)
  let sx = 0,
    sy = 0,
    step = 0,
    selected = -1
  const reset = () => {
    sx = sy = step = 0
    if (selected >= 0) models[selected].root.visible = false
    selected = -1
    for (const hand of hands) hand.hide()
    scope.mesh.visible = false
  }

  function modelo(slot) {
    if (!models[slot]) {
      const model = (models[slot] = modeloPulso(slot, materials))
      model.root.visible = false
      layer.add(model.root)
    }
    return models[slot]
  }
  function draw({
    dt,
    time,
    slot = 0,
    aim = 0,
    kick = 0,
    flash = 0,
    reload = -1,
    lower = 0,
    walk = 0,
    run = 0,
    dx = 0,
    dy = 0,
    ammo = 0,
    max = 1,
    day = 1,
    rain = 0,
  }) {
    if (slot !== selected) {
      reset()
      selected = slot
      modelo(slot).root.add(burst.group)
    }
    const { spec, root, core, rotor, displayAmmo, dot, pulse, drops } = models[slot]
    const aspect = camera.aspect
    if (aspect !== eye.aspect) {
      eye.aspect = aspect
      eye.updateProjectionMatrix()
    }
    const gold = u.gold.value * (1 - rain)
    inverseView.copy(camera.quaternion).invert()
    ambient.intensity = 0.58 + day * 0.76
    key.position
      .copy(u.sun.value)
      .applyQuaternion(inverseView)
      .lerp(bounce, 0.15 + rain * 0.61)
    key.color
      .setHex(0x87aaff)
      .lerp(sun, day)
      .lerp(sunset, gold * 0.82)
    key.intensity = 0.62 + day * (3.22 - rain * 1.8) + gold * 0.86
    rim.intensity = 0.92 + day * 1.04
    layer.environmentIntensity = 0.34 + day * 1.11
    layer.environmentRotation.y = -camera.rotation.y
    materials.alloy.roughness = 0.53 - rain * 0.17
    drops.visible = rain > 0.01
    drops.material.opacity = rain * 0.72
    const zoom = slot === 2 ? ease(aim, 0.57, 0.96) : 0
    scope.update(zoom, eye)
    root.visible = zoom < 0.5
    if (dot) dot.material.opacity = ease(aim, 0.42, 0.79)
    const dtSafe = clamp(dt, 0.001, 0.08)
    const smoothing = 1 - Math.exp(-dtSafe * 13)
    sx = mix(sx, clamp(dx / (dtSafe * 750), -1, 1), smoothing)
    sy = mix(sy, clamp(dy / (dtSafe * 750), -1, 1), smoothing)
    step += dt * (7.7 + run * 4.34)
    const tilt = ease(reload, 0, 0.22) * (1 - ease(reload, 0.76, 1))
    const hurry = run * (1 - tilt)
    const gait = walk * (1 - 0.7 * tilt)
    const align = ease(aim, 0, 0.81)
    const relax = 1 - align
    // A short impulse, then a damped settle. The reticle remains centred in the lens.
    const age = 1 - kick
    const recoil =
      (Math.cos(age * 4.65) * Math.exp(-age * 2.84) * kick + 0.37 * kick ** 2) * [0.64, 1.28, 1.04][slot]
    const tuck = ease(reload, 0.18, 0.23) * (1 - ease(reload, 0.23, 0.33))
    const seat = ease(reload, 0.67, 0.77) * (1 - ease(reload, 0.77, 0.83))
    const settle = seat * 0.72 - tuck * 0.47
    const breath = sin(time * 1.63) * 0.81 + sin(time * 3.26 + 0.78) * 0.19
    const bob = (sin(step) + 0.07 * sin(step * 3.1)) * gait
    const narrow = clamp(aspect / 0.92, 0.45, 1)
    // Keep the on-model readout clear of the kit panel on smaller desktop windows.
    const width = globalThis.innerWidth || 1600
    const clearance = width > 800 ? clamp((1570 - width) / 475) * 0.049 : 0
    const horizontal =
      (0.178 - clearance) * narrow +
      0.012 * bob -
      0.018 * sx +
      0.0045 * breath -
      0.011 * seat -
      0.049 * tilt -
      0.038 * hurry
    const vertical =
      -0.163 +
      0.004 * cos(time * 1.63) +
      0.01 * settle -
      0.009 * cos(step * 2) * gait +
      0.018 * sy +
      0.074 * tilt -
      0.064 * hurry
    root.position.set(
      horizontal * relax + 0.11 * lower,
      mix(vertical, -spec.y * 0.001, align) - 0.48 * lower + 0.011 * recoil * relax,
      mix(
        -0.428 - 0.049 * tilt - 0.055 * (1 - narrow) + [0, -0.022, -0.01][slot],
        slot === 2 ? -0.17 : -0.303,
        align,
      ) +
        recoil * 0.032 +
        0.008 * settle +
        0.017 * hurry * bob,
    )
    root.rotation.set(
      (0.087 +
        0.041 * sy +
        0.016 * gait * cos(step * 2) +
        0.05 * tilt -
        0.21 * hurry +
        0.076 * hurry * bob +
        0.082 * recoil +
        0.022 * settle) *
        relax -
        0.83 * lower,
      ((slot === 2 ? 0.17 : 0.219) * narrow +
        0.044 * sx +
        0.29 * tilt +
        0.51 * hurry +
        0.024 * bob +
        0.013 * settle) *
        relax +
        0.53 * lower,
      (0.047 - 0.046 * sx - 0.027 * bob - 0.355 * tilt - 0.34 * hurry + 0.018 * recoil + 0.04 * settle) *
        relax -
        0.69 * lower,
      'YXZ',
    )
    // Reach, extract, exchange out of frame, insert, return to the support.
    const reach = ease(reload, 0.035, 0.195) * (1 - ease(reload, 0.8, 0.975))
    const out = ease(reload, 0.21, 0.345) * (1 - ease(reload, 0.66, 0.79))
    const down = ease(reload, 0.31, 0.489) * (1 - ease(reload, 0.514, 0.677))
    const depleted = reload > 0.5 ? 0 : Math.max(ease(reload, 0.05, 0.25), 1 - ease(ammo / max, 0, 0.25))
    pulse.color
      .setHex(spec.color)
      .lerp(empty, depleted)
      .multiplyScalar(0.93 + 0.07 * sin(time * 3.7) + flash * 0.9 - depleted * (0.57 + 0.25 * sin(time * 9)))
    core.position.set(-54 - out * (100 + down * 44), out * 12 - down * 376, -40 + out * 77 + 25 * down)
    core.rotation.z = -0.24 * out - 0.09 * down
    rotor.rotation.x = 0.37 * out + 0.12 * settle
    const pos = V(),
      rot = new T.Quaternion()
    for (const h of hands) {
      if (!root.visible) {
        h.hide()
        continue
      }
      if (h.s > 0) pos.set(36, -78, 44)
      else {
        const clear = sin(reach * PI)
        pos.set(
          mix(-37, core.position.x - 47, reach) - clear * 87,
          mix(-78, core.position.y - 4, reach) - clear * 28,
          mix(spec.support, core.position.z + 7, reach),
        )
      }
      pos.multiplyScalar(0.001).applyQuaternion(root.quaternion).add(root.position)
      rot.copy(root.quaternion)
      if (h.s < 0) rot.multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), core.rotation.z))
      rot.multiply(h.grip)
      h.put('wheel', pos, rot, V(h.s * 0.275, -0.42 - lower * 0.42, -0.066))
    }
    displayAmmo(ammo, max, reload)
    burst.update(spec, flash, time)
    const clear = renderer.autoClear,
      info = renderer.info.autoReset
    try {
      renderer.autoClear = false
      renderer.info.autoReset = false
      renderer.clearDepth()
      renderer.render(layer, eye)
    } finally {
      renderer.autoClear = clear
      renderer.info.autoReset = info
    }
  }
  function warm(slot) {
    // Arcade slots use the hand rig. Only these three slots have a SUR model.
    if (slot >= 0 && slot < 3) modelo(slot)
    return renderer.compileAsync(layer,eye)
  }
  return { draw, reset, modelo, warm, environment: materials.city }
}
