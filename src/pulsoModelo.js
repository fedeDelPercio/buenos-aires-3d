import { T } from './engine.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { sin, cos, PI } = Math
const V = (...xs) => new T.Vector3(...xs)
const metal = 0x424447,
  iron = 0x262726,
  black = 0x111315,
  carbon = 0x323130,
  silver = 0x93928b,
  copper = 0x7f5d41,
  ice = 0xe1e5e4
const sides = [-1, 1]
const X = [0, 0, PI * 0.5],
  Z = [PI * 0.5, 0, 0]
export const palette = [
  {
    name: 'RÁFAGA',
    id: 'RF 01',
    color: 0xa9c6d5,
    enamel: 0x35393c,
    trim: 0x686a69,
    pipe: 0x383c3e,
    y: 99,
    l: -421,
    support: -205,
  },
  {
    name: 'TRUENO',
    id: 'TR 02',
    color: 0xe8b972,
    enamel: 0x886a47,
    trim: 0x9a866b,
    pipe: 0x6b5143,
    y: 101,
    l: -358,
    support: -178,
  },
  {
    name: 'PRISMA',
    id: 'PR 03',
    color: 0xb0d1b2,
    enamel: 0x596248,
    trim: 0x7d7e65,
    pipe: 0x303434,
    y: 112,
    l: -624,
    support: -239,
  },
]
// Merge parts by surface instead of issuing a call per bevel, screw or vent.
class Shell {
  constructor(group, materials) {
    this.parent = group
    this.materials = materials
    this.data = {}
  }
  add(g, c, x = 0, y = 0, z = 0, r = null, k = 'alloy') {
    const pack = (this.data[k] ??= { p: [], n: [], rgb: [], uv: [], i: [] })
    const { position, normal } = g.attributes,
      base = pack.p.length / 3
    const tint = new T.Color(c)
    const rot = new T.Quaternion()
    if (r) rot.setFromEuler(new T.Euler(...r))
    const p = V(),
      n = V()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyQuaternion(rot)
      n.fromBufferAttribute(normal, i).applyQuaternion(rot)
      p.x += x
      p.y += y
      p.z += z
      pack.p.push(p.x, p.y, p.z)
      pack.n.push(n.x, n.y, n.z)
      // The wear pattern spans adjoining plates, in object coordinates.
      pack.uv.push((p.x - p.z * 0.716) / 151, (p.y + p.z * 0.62) / 151)
      const edge = Math.min(1, (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z) - 1) * 2)
      const dip = Math.exp(-Math.abs(p.y - 39) * 0.13) * (Math.abs(p.x) < 34 ? 0.27 : 0.055)
      const ao = k === 'halo' ? 1 : 0.9 + 0.22 * n.y + 0.052 * n.z + 0.04 * edge - dip
      // A worn powder coat is lighter over the bevels, exposing flecks of silver.
      const scuff =
        k === 'alloy' ? edge * Math.max(0, 0.006 + 0.044 * sin(p.x * 0.7 + p.z * 0.55) * cos(p.y * 0.83)) : 0
      pack.rgb.push(tint.r * ao + scuff, tint.g * ao + scuff, tint.b * ao + scuff)
    }
    if (g.index) for (const id of g.index.array) pack.i.push(base + id)
    else for (let i = 0; i < position.count; i++) pack.i.push(base + i)
    g.dispose()
    return this
  }
  box(c, x, y, z, w, h, d, b = 0, r = null, k) {
    return this.add(
      b ? new RoundedBoxGeometry(w, h, d, b > 8 ? 2 : 1, b) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      r,
      k,
    )
  }
  disc(c, x, y, z, a, b, h, r = Z, k, n = 28) {
    return this.add(new T.CylinderGeometry(a, b, h, n), c, x, y, z, r, k)
  }
  torus(c, x, y, z, r, w, k, m = null, n = 48) {
    return this.add(new T.TorusGeometry(r, w, 7, n), c, x, y, z, m, k)
  }
  trace(c, points, r, k) {
    return this.add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), points.length * 3, r, 7, false),
      c,
      0,
      0,
      0,
      null,
      k,
    )
  }
  shell(c, x, y, rows, k) {
    const p = [],
      i = []
    for (const [z, w, h, b, dy = 0, dx = 0] of rows) {
      const start = p.length / 3
      for (let q = 0; q < 4; q++)
        for (let j = 0; j < 4; j++) {
          const a = ((q + j / 3) * PI) / 2
          const m = ((q + 0.5) * PI) / 2
          p.push(
            dx + Math.sign(cos(m)) * (w * 0.5 - b) + b * cos(a),
            dy + Math.sign(sin(m)) * (h * 0.5 - b) + b * sin(a),
            z,
          )
          const a1 = start + q * 4 + j,
            b1 = start + ((q * 4 + j + 1) % 16)
          if (start) i.push(a1 - 16, b1 - 16, a1, b1 - 16, b1, a1)
        }
    }
    const last = p.length / 3 - 16
    for (let j = 1; j < 15; j++) i.push(0, j + 1, j, last, last + j, last + j + 1)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(i)
    g.computeVertexNormals()
    return this.add(g, c, x, y, 0, null, k)
  }
  screw(x, y, z, axis = 'left', size = 1) {
    const r = axis === 'left' ? X : axis === 'top' ? null : Z
    const dx = axis === 'left' ? -1 : 0,
      dy = axis === 'top' ? 1 : 0,
      dz = axis === 'rear' ? 1 : 0
    this.disc(black, x, y, z, 4.55 * size, 4.55 * size, 1.3, r, 'rubber', 14)
    this.disc(
      silver,
      x + dx * 0.57,
      y + dy * 0.57,
      z + dz * 0.57,
      3.28 * size,
      3.28 * size,
      1,
      r,
      'bright',
      14,
    )
    this.disc(
      black,
      x + dx * 0.97,
      y + dy * 0.97,
      z + dz * 0.97,
      1.65 * size,
      1.65 * size,
      0.41,
      r,
      'rubber',
      6,
    )
  }
  finish() {
    for (const [key, pack] of Object.entries(this.data)) {
      const g = new T.BufferGeometry()
      for (const [id, name, n] of [
        ['p', 'position', 3],
        ['n', 'normal', 3],
        ['rgb', 'color', 3],
        ['uv', 'uv', 2],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(pack[id], n))
      g.setIndex(pack.i)
      this.parent.add(new T.Mesh(g, this.materials[key]))
    }
    return this.parent
  }
}
function map(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function acabados() {
  let seed = 173
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const wear = map(512, 512, (c, w, h) => {
    const d = c.getImageData(0, 0, w, h)
    for (let i = 0; i < d.data.length; i += 4) {
      const l = 178 + rnd() * 77
      d.data[i] = l
      d.data[i + 1] = l
      d.data[i + 2] = l
      d.data[i + 3] = 255
    }
    c.putImageData(d, 0, 0)
    for (let i = 0; i < 64; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = rnd() * 49 + 9
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, i % 2 ? 'rgba(21,21,16,.31)' : 'rgba(255,243,220,.46)')
      g.addColorStop(1, 'rgba(200,210,220,0)')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 1320; i++) {
      c.strokeStyle = i % 3 ? 'rgba(40,40,38,.23)' : 'rgba(255,250,235,.68)'
      const x = rnd() * w,
        y = rnd() * h
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 54 * rnd(), y + (rnd() - 0.5) * 6)
      c.stroke()
    }
    for (let i = 0; i < 48; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        s = rnd() * 18
      const angle = rnd() * PI
      c.lineWidth = rnd() * 1.4 + 0.4
      c.strokeStyle = 'rgba(55,48,44,.42)'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + cos(angle) * s, y + sin(angle) * s)
      c.stroke()
      c.strokeStyle = 'rgba(255,255,255,.82)'
      c.beginPath()
      c.moveTo(x + 1, y + 0.6)
      c.lineTo(x + 1 + cos(angle) * s, y + 0.6 + sin(angle) * s)
      c.stroke()
    }
  })
  wear.wrapS = wear.wrapT = T.RepeatWrapping
  const grain = map(384, 384, (c, w, h) => {
    const d = c.getImageData(0, 0, w, h)
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.floor(180 + rnd() * 75)
      d.data[i] = v
      d.data[i + 1] = v
      d.data[i + 2] = v
      d.data[i + 3] = 255
    }
    c.putImageData(d, 0, 0)
    for (let i = 0; i < 440; i++) {
      const x = rnd() * w,
        y = rnd() * h
      c.fillStyle = rnd() > 0.5 ? 'rgba(250,244,237,.32)' : 'rgba(24,19,14,.28)'
      c.beginPath()
      c.ellipse(x, y, 1 + rnd() * 2, 0.5 + rnd(), i * 0.048, 0, PI * 2)
      c.fill()
    }
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  const weave = map(256, 256, (c, w, h) => {
    c.fillStyle = '#e2e5e8'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 1.5
    for (let i = -w; i < 2 * w; i += 5) {
      c.strokeStyle = 'rgba(58,59,67,.28)'
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i - h, h)
      c.stroke()
      c.strokeStyle = 'rgba(238,235,225,.34)'
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i + h, h)
      c.stroke()
    }
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  const city = map(512, 256, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h)
    for (const [t, col] of [
      [0, '#8db6e6'],
      [0.4, '#f1f4fc'],
      [0.53, '#cbbba8'],
      [0.6, '#696467'],
      [1, '#363b43'],
    ])
      grad.addColorStop(t, col)
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; ) {
      const width = 12 + Math.floor(rnd() * 38),
        y = 65 + rnd() * 55
      c.fillStyle = ['#26374a', '#544f50', '#8a8178', '#536071'][Math.floor(rnd() * 4)]
      c.fillRect(x, y, width, 154 - y)
      for (let u = x + 3; u < x + width - 3; u += 5)
        for (let v = y + 4; v < 142; v += 7) {
          c.fillStyle = rnd() < 0.39 ? '#e5cda7' : '#394758'
          c.fillRect(u, v, 3, 4)
        }
      x += width + 6
    }
    c.fillStyle = '#ffffff'
    c.fillRect(70, 35, 114, 12)
    c.fillRect(282, 30, 29, 36)
  })
  city.mapping = T.EquirectangularReflectionMapping
  const surface = (roughness, metalness, tex = wear) =>
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: tex,
      roughness,
      metalness,
      roughnessMap: tex === wear ? grain : null,
      bumpMap: tex,
      bumpScale: tex === wear ? 0.00046 : 0.00029,
      side: T.DoubleSide,
    })
  return {
    city,
    alloy: surface(0.48, 0.57),
    rubber: surface(0.78, 0.045, grain),
    bright: surface(0.34, 0.77),
    cloth: surface(0.84, 0.02, weave),
    halo: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  }
}
function panel(group, t, x, y, z, w, h, rx = 0, ry = 0) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
  )
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, 0)
  group.add(mesh)
  return mesh
}
// The housing carries a tiny engraved nameplate instead of a backlit panel.
function markings(spec) {
  return map(512, 108, (c, w, h) => {
    c.fillStyle = '#98978c'
    c.textBaseline = 'middle'
    c.font = '500 27px monospace'
    c.fillText('S U R    /   ' + spec.name + '  ·  ' + spec.id, 16, 26)
    c.font = '20px monospace'
    c.fillText('BUENOS AIRES       ARGENTINA', 16, 63)
    c.fillStyle = '#77796f'
    for (let i = 0; i < 85; i++) c.fillRect(16 + i * 3, 76, i % 3 ? 1 : 2, 14)
    c.fillStyle = '#cecbc0'
    c.fillText('MZA 20 — 13493', 310, 85)
  })
}
function display(group, spec, slot) {
  const tex = map(240, 100, () => {}),
    c = tex.image.getContext('2d')
  const z = slot === 1 ? 133 : 124
  panel(group, tex, slot === 0 ? -12 : slot === 1 ? 0 : 10, 12, z + 0.6, 26, 10.8, -0.26)
  let last = ''
  return (ammo, max, reload) => {
    const busy = reload >= 0
    const key = busy ? 100 + Math.floor(reload * 7) : ammo
    if (key === last) return
    last = key
    const tint = busy || !ammo ? '#e8ae71' : '#c0c9ab'
    c.fillStyle = '#131511'
    c.fillRect(0, 0, 240, 100)
    c.textBaseline = 'middle'
    c.fillStyle = tint
    c.font = 'bold 69px monospace'
    c.fillText(busy ? '––' : String(Math.max(0, ammo)).padStart(2, '0'), 10, 53, 95)
    c.font = 'bold 23px monospace'
    c.fillText(spec.id, 113, 34)
    c.fillRect(112, 55, 106, 3)
    c.fillRect(112, 79, 106, 3)
    for (let j = 0; j < 7; j++) {
      c.fillStyle = j < (busy ? 7 * reload : (7 * ammo) / Math.max(1, max)) ? tint : '#44453c'
      c.fillRect(114 + j * 15, 60, 12, 17)
    }
    const sheen = c.createLinearGradient(0, 0, 65, 96)
    sheen.addColorStop(0, '#cfe3e83d')
    sheen.addColorStop(0.51, '#cbbfaf21')
    sheen.addColorStop(0.515, '#10120c00')
    sheen.addColorStop(1, '#ffffff08')
    c.fillStyle = sheen
    c.fillRect(0, 0, 240, 100)
    tex.needsUpdate = true
  }
}
// The complete sight lives above the silhouette, so that the aperture is open.
function optic(m, root, spec, slot) {
  const y = spec.y
  m.box(black, 0, 49, 15, 58, 14, 112, 5)
  m.box(metal, 0, 56, 19, 68, 8, 85, 3)
  for (const h of sides) {
    m.box(iron, h * 27, 57, 13, 10, 17, 76, 3)
    for (let i = 0; i < 7; i++) m.box(black, h * 32, 57, -17 + 9 * i, 2, 11, 3)
  }
  if (slot === 2) {
    for (let i = -1; i < 2; i += 2) m.box(iron, 0, 67, 10 + 53 * i, 36, 38, 21, 4)
    for (const [z, r, w, c] of [
      [-86, 38, 27, iron],
      [-70, 38, 4, spec.enamel],
      [-49, 33, 34, metal],
      [-18, 32, 24, iron],
      [19, 34, 49, black],
      [46, 35, 7, silver],
      [52, 35, 6, black],
      [70, 41, 32, iron],
      [89, 43, 8, black],
    ]) {
      m.disc(c, 0, y, z, r, r, w, Z, 'alloy', 48)
    }
    for (let i = 0; i < 56; i++) {
      const a = (2 * PI * i) / 56
      m.box(i % 7 ? metal : silver, 41 * cos(a), y + 41 * sin(a), 69, 2, 2, 25, 0, [0, 0, a])
    }
    for (const s of sides) {
      m.disc(iron, 35 * s, y, 19, 16, 16, 21, X)
      m.disc(black, 45 * s, y, 19, 14, 14, 5, X)
      m.disc(metal, 47 * s, y, 19, 10, 10, 4, X)
      m.disc(spec.enamel, 49 * s, y, 19, 7, 7, 2, X)
    }
    m.disc(iron, 0, y + 33, 18, 17, 17, 17, null)
    m.disc(silver, 0, y + 41, 18, 15, 16, 2, null, 'bright')
    m.disc(black, 0, y + 44, 18, 16, 16, 4, null)
    for (let i = 0; i < 16; i++) {
      let a = (2 * PI * i) / 16
      m.box(metal, 17 * cos(a), y + 36, 18 + 17 * sin(a), 2, 8, 3, 0, [0, -a, 0])
    }
    m.torus(black, 0, y, 92, 37.8, 5, 'rubber')
    m.torus(metal, 0, y, 94, 31, 1, 'bright')
    for (let j = 0; j < 72; j++) {
      const a = (PI * 2 * j) / 72
      if (j % 3 === 0)
        m.box(j % 9 ? metal : 0x827c69, 39 * cos(a), y + 39 * sin(a), 97, 4, 0.9, 0.8, 0, [0, 0, a])
    }
    const lens = map(256, 256, (c, w, h) => {
      const g = c.createRadialGradient(109, 117, 5, 130, 128, 123)
      g.addColorStop(0, '#33413e')
      g.addColorStop(0.48, '#171f22')
      g.addColorStop(0.72, '#100f1a')
      g.addColorStop(0.87, '#243335')
      g.addColorStop(1, '#020412')
      c.beginPath()
      c.arc(128, 128, 127, 0, PI * 2)
      c.fillStyle = g
      c.fill()
      c.clip()
      c.fillStyle = 'rgba(172,194,200,.19)'
      c.beginPath()
      c.ellipse(115, 24, 120, 76, -0.47, 0, PI * 2)
      c.fill()
      c.fillStyle = 'rgba(255,255,255,.3)'
      c.beginPath()
      c.ellipse(60, 47, 33, 9, -0.69, 0, PI * 2)
      c.fill()
      c.fillStyle = '#b3caae'
      c.fillRect(126, 126, 4, 4)
      c.strokeStyle = 'rgba(207,215,224,.35)'
      c.lineWidth = 1.3
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.arc(128, 128, 113 + i * 4, 2.2 + i * 0.19, 4.33 + i * 0.09)
        c.stroke()
      }
    })
    panel(root, lens, 0, y, 95, 62, 62)
  } else {
    const round = slot === 1
    m.box(iron, 0, 62, 33, 80, 13, 46, 4)
    if (round) {
      for (const s of sides) {
        m.box(spec.enamel, s * 38, 73, 29, 18, 29, 49, 7, [0, 0, -s * 0.17])
        m.screw(s * 40, 73, 54, 'rear', 0.88)
      }
      for (let i = 0; i < 5; i++)
        m.torus(i === 1 ? spec.enamel : iron, 0, y, 13 + i * 9, 38, 6, 'alloy', null, 64)
      m.torus(black, 0, y, 51, 34, 3, 'rubber')
      m.torus(silver, 0, y, 54, 36, 0.65, 'bright')
    } else {
      for (const s of sides) {
        m.box(iron, s * 35, y - 3, 37, 10, 63, 32, 4)
        m.box(black, s * 35, y - 3, 53, 9, 58, 3, 1)
        m.box(spec.enamel, s * 38, y - 1, 32, 8, 32, 23, 2)
        m.box(iron, s * 29, y + 27, 37, 10, 22, 32, 4, [0, 0, s * 0.72])
        m.box(black, s * 29, y + 27, 53, 7, 22, 3, 1, [0, 0, s * 0.72])
        m.screw(s * 35, y - 23, 55, 'rear', 0.62)
        m.screw(s * 35, y + 15, 55, 'rear', 0.58)
        m.box(spec.trim, s * 35, y - 12, 55, 2, 5, 0.8, 0)
        m.box(black, s * 38, y + 2, 31, 11, 31, 24, 2, null, 'rubber')
        for (let j = 0; j < 5; j++) m.box(metal, s * 43.5, y - 10 + j * 5, 31, 1.5, 2, 20, 0)
        m.screw(s * 44, y + 13, 33, 'left', 0.61)
      }
      m.box(iron, 0, y + 34, 37, 53, 9, 32, 4)
      m.box(black, 0, y + 34, 53, 51, 6, 3, 1)
    }
    const lens = map(240, 240, (c) => {
      const grad = c.createLinearGradient(25, 0, 210, 240)
      grad.addColorStop(0, 'rgba(129,170,189,.35)')
      grad.addColorStop(0.3, 'rgba(118,191,210,.09)')
      grad.addColorStop(0.62, 'rgba(178,122,186,.035)')
      grad.addColorStop(1, 'rgba(198,154,105,.24)')
      if (round) {
        c.beginPath()
        c.arc(120, 120, 118, 0, PI * 2)
        c.clip()
      }
      c.fillStyle = grad
      c.fillRect(0, 0, 240, 240)
      c.fillStyle = 'rgba(255,255,255,.13)'
      c.beginPath()
      c.ellipse(33, 7, 147, 54, -0.7, 0, 2 * PI)
      c.fill()
    })
    panel(root, lens, 0, y, 34, round ? 69 : 64, 65)
    const point = map(256, 256, (c) => {
      const glow = c.createRadialGradient(128, 128, 2, 128, 128, 43)
      glow.addColorStop(0, '#ff5221')
      glow.addColorStop(0.36, 'rgba(255,63,7,.6)')
      glow.addColorStop(1, 'rgba(255,67,11,0)')
      c.fillStyle = glow
      c.fillRect(0, 0, 256, 256)
      c.beginPath()
      c.arc(128, 128, 11, 0, PI * 2)
      c.fillStyle = '#fffbbe'
      c.fill()
      c.lineWidth = 6
      c.strokeStyle = '#ff341b'
      c.stroke()
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2
        c.beginPath()
        c.arc(128, 128, 78, a + 0.29, a + PI / 2 - 0.29)
        c.lineWidth = 9
        c.strokeStyle = 'rgba(48,12,9,.56)'
        c.stroke()
        c.lineWidth = 4
        c.strokeStyle = '#ff4b1b'
        c.stroke()
      }
    })
    const dot = panel(root, point, 0, y, 55, round ? 24 : 17, round ? 24 : 17)
    dot.renderOrder = 2
    return dot
  }
}
function rafaga(m, s) {
  m.shell(s.enamel, 0, 0, [
    [-361, 53, 54, 9, 2],
    [-353, 73, 64, 14, 3],
    [-302, 83, 71, 13],
    [-168, 90, 77, 12],
    [-137, 84, 71, 10, -4],
    [-101, 76, 67, 9, -5],
    [-94, 69, 61, 8, -4],
  ])
  m.shell(iron, 0, 0, [
    [-330, 67, 9, 4, 34],
    [-286, 79, 19, 5, 36],
    [-121, 79, 19, 6, 36],
    [-102, 65, 14, 4, 35],
  ])
  for (const e of sides) {
    m.box(black, e * 43, 6, -231, 8, 28, 195, 3)
    m.box(iron, e * 46, 7, -232, 7, 22, 192, 3)
    for (let j = 0; j < 8; j++) {
      const z = -298 + 20 * j
      m.box(black, e * 50, 6, z, 4, 16, 13, 4, [0.31, 0, 0], 'rubber')
      m.box(metal, e * 49, 5, z - 6, 4, 21, 3, 1, [0.31, 0, 0])
      m.box(black, e * 28, 41, z - 2, 12, 4, 9, 1)
      m.box(metal, e * 28, 42, z + 2, 12, 3, 1)
    }
    m.box(iron, e * 30, 34, -224, 13, 10, 181, 3)
    for (const z of [-319, -136]) m.screw(e * 45, -8, z, 'left', 0.81)
    m.trace(
      black,
      [
        [e * 32, 16, -324],
        [e * 35, 34, -305],
        [e * 38, 25, -213],
        [e * 41, 19, -131],
      ],
      2,
      'rubber',
    )
  }
  m.disc(iron, 0, 2, -384, 33, 27, 56, Z)
  m.disc(black, 0, 2, -407, 31, 31, 17, Z)
  for (const z of [-364, -386, -402, -415]) m.torus(z === -386 ? carbon : iron, 0, 2, z, 29, 3, 'alloy')
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    m.box(iron, 31 * cos(a), 31 * sin(a) + 2, -378, 5, 8, 42, 1, [0, 0, a])
  }
  for (let i = 0; i < 15; i++) {
    m.box(i % 5 ? carbon : metal, 0, 46, -311 + i * 13, 27, 7, 7, 1)
    m.box(black, 0, 49, -311 + i * 13, 5, 2, 5)
  }
  m.box(iron, 0, 41, -333, 45, 12, 24, 4)
  m.box(black, 0, 45, -333, 28, 9, 18, 3)
  for (const s of sides) m.screw(s * 18, 45, -334, 'top', 0.54)
  m.shell(iron, 0, -5, [
    [-141, 90, 69, 9],
    [-123, 98, 85, 8],
    [-89, 98, 85, 8],
    [-75, 87, 80, 6],
  ])
  m.box(black, -49, -2, -110, 6, 51, 18, 2)
  for (let j = 0; j < 3; j++) m.box(j === 1 ? ice : metal, -51, 16 - j * 11, -111, 3, 7, 14, 1)
}
function trueno(m, s) {
  m.shell(iron, 0, 0, [
    [-326, 88, 65, 12],
    [-298, 136, 81, 18],
    [-93, 137, 87, 19],
    [-51, 97, 85, 15],
  ])
  for (const e of sides) {
    const x = 38 * e
    m.disc(carbon, x, 2, -321, 32, 34, 72, Z, 'alloy', 14)
    for (const [z, r, c] of [
      [-352, 33, iron],
      [-338, 33, copper],
      [-320, 33, carbon],
      [-309, 32, iron],
    ])
      m.torus(c, x, 2, z, r, 3, 'alloy')
    m.shell(s.enamel, x, 0, [
      [-308, 64, 68, 18],
      [-292, 70, 86, 18],
      [-255, 76, 95, 19],
      [-97, 76, 97, 20],
      [-75, 70, 87, 16],
      [-62, 53, 70, 11],
    ])
    m.box(black, e * 67, 35, -176, 23, 19, 153, 5, [0, 0, -e * 0.69])
    for (let j = 0; j < 8; j++) {
      m.box(metal, e * 69, 39, -239 + j * 17, 11, 5, 9, 1, [0, 0, -e * 0.69])
      m.box(iron, e * 75, 0, -239 + j * 17, 7, 43, 10, 1, [0.3, 0, 0], 'rubber')
    }
    m.box(iron, x, 48, -208, 20, 6, 128, 3)
    m.box(metal, x, 51, -209, 6, 4, 107, 1)
    for (let i = 0; i < 3; i++) m.box(black, e * 56, 47, -137 + i * 16, 5, 5, 6, 0)
    for (const z of [-282, -97]) m.screw(x, 48, z, 'top', 1.04)
    m.trace(
      copper,
      [
        [e * 76, 12, -101],
        [e * 89, 25, -75],
        [e * 76, 30, -49],
        [e * 54, 23, -24],
      ],
      5,
      'bright',
    )
    m.box(iron, e * 49, 0, -62, 25, 59, 8, 3)
    for (let i = 0; i < 6; i++) m.box(i % 2 ? iron : s.trim, e * 49, -22 + i * 9, -57, 16, 3, 3)
  }
  m.box(black, 0, 45, -206, 30, 15, 196, 5)
  for (const side of sides) {
    m.box(iron, side * 77, 0, -171, 5, 56, 154, 2, null, 'rubber')
    for (let j = 0; j < 10; j++) m.box(metal, side * 80, 0, -229 + j * 13, 3, 40, 5, 1, [-0.19, 0, 0])
    for (const z of [-259, -103]) {
      m.box(metal, side * 64, 1, z, 22, 56, 13, 4)
      m.screw(side * 75, 10, z, 'left', 0.8)
      m.screw(side * 75, -12, z, 'left', 0.8)
    }
  }
  for (let j = 0; j < 10; j++) m.box(metal, 0, 54, -292 + 18 * j, 27, 7, 7, 2)
}
function prisma(m, s) {
  m.shell(metal, 0, 0, [
    [-380, 48, 57, 11],
    [-358, 71, 75, 13],
    [-233, 78, 77, 8],
    [-89, 90, 83, 8],
    [-74, 85, 77, 7],
  ])
  for (const e of sides) {
    const x = 28 * e
    m.shell(iron, x, 0, [
      [-624, 11, 24, 5],
      [-599, 20, 42, 8],
      [-359, 30, 61, 7],
      [-324, 34, 68, 8],
      [-305, 22, 59, 8],
    ])
    m.box(carbon, e * 17, 5, -474, 4, 8, 241, 1)
    m.box(s.trim, x, 24, -484, 13, 6, 225, 1, [0.045, 0, 0])
    for (let i = 0; i < 5; i++) {
      m.box(i === 4 ? s.enamel : metal, x, 0, -559 + i * 46, 35, 52 + i * 4, 11, 4)
    }
    m.box(black, e * 38, 0, -248, 9, 38, 196, 5)
    m.box(black, e * 43, 0, -249, 3, 12, 182, 1)
    for (let j = 0; j < 7; j++) m.box(s.enamel, e * 44, -2, -327 + j * 25, 10, 58, 10, 2, [0.48, 0, 0])
    m.box(s.enamel, e * 32, 34, -215, 17, 12, 228, 4)
    m.trace(
      s.pipe,
      [
        [e * 33, 19, -105],
        [e * 61, 26, -71],
        [e * 69, 10, -25],
        [e * 51, 17, 23],
      ],
      4,
      'bright',
    )
  }
  m.disc(copper, 0, 2, -473, 5, 7, 220, Z, 'alloy', 6)
  m.shell(s.enamel, 0, 0, [
    [-609, 63, 50, 8],
    [-602, 73, 59, 10],
    [-486, 78, 69, 12],
    [-379, 89, 72, 12],
    [-364, 83, 69, 10],
  ])
  for (let j = 0; j < 9; j++) {
    m.box(black, 0, 28 + j * 0.89, -587 + 23 * j, 38, 6, 12, 2)
    m.box(metal, 0, 31 + j * 0.89, -587 + 23 * j, 33, 3, 2)
  }
  for (const side of sides) {
    m.box(iron, side * 40, 2, -472, 9, 16, 180, 3)
    for (let j = 0; j < 5; j++) m.screw(side * 45, 2, -542 + j * 34, 'left', 0.64)
  }
  m.box(black, 0, 40, -220, 52, 12, 260, 3)
  for (let i = 0; i < 11; i++) m.box(metal, 0, 47, -335 + i * 20, 34, 5, 11, 2)
  m.torus(black, 0, 0, -341, 44, 2, 'rubber')
  m.torus(s.enamel, 0, 0, -356, 42, 5, 'alloy')
}

function humedad(root, spec, slot) {
  // Small beads catch the city lights along the edge, away from the reticle.
  const texture = map(256, 256, (c) => {
    for (let i = 0; i < 71; i++) {
      const a = i * 2.39996,
        r = 57 + ((i * 19) % 58)
      const x = 128 + r * cos(a),
        y = 128 + r * sin(a)
      const radius = i % 7 === 0 ? 4.8 : 1 + (i % 3)
      const glint = c.createRadialGradient(x - radius * 0.41, y - radius * 0.64, 0.3, x, y, radius)
      glint.addColorStop(0, '#ffffff')
      glint.addColorStop(0.28, '#b5cfde52')
      glint.addColorStop(0.76, '#05132878')
      glint.addColorStop(1, '#d1e0edbb')
      c.fillStyle = glint
      c.beginPath()
      c.arc(x, y, radius, 0, PI * 2)
      c.fill()
    }
  })
  const w = slot === 2 ? 60 : 64
  const beads = panel(root, texture, 0, spec.y, slot === 2 ? 96 : 35, w, w)
  beads.renderOrder = 1
  return beads
}

export function modeloPulso(slot, materials) {
  const spec = palette[slot]
  const root = new T.Group(),
    m = new Shell(root, materials)
  root.scale.setScalar(0.001)
  ;[rafaga, trueno, prisma][slot](m, spec)
  const cx = slot === 0 ? -12 : slot === 1 ? 0 : 10,
    cz = slot === 1 ? 133 : 124
  m.shell(iron, 0, 0, [
    [-98, 75, 72, 12],
    [-89, 87, 84, 11],
    [54, 85, 80, 11],
    [90, 78, 75, 12],
    [cz - 8, 74, 66, 9],
  ])
  // Separate seams, shadow gaps and material breaks along the casting.
  m.box(spec.enamel, 0, 0, 42, 90, 71, 104, 8)
  m.box(black, 0, 38, 69, 71, 8, 71, 3)
  for (let side of sides) {
    m.box(slot === 0 ? iron : spec.enamel, side * 37, 20, 46, 12, 39, 119, 4)
    m.screw(side * 42, 22, 91, 'left', 0.72)
    m.screw(side * 42, 22, 53, 'left', 0.72)
    m.box(black, side * 43, -14, 43, 6, 34, 100, 4, null, 'rubber')
    m.box(metal, side * 43, -32, 40, 6, 4, 95, 1)
    m.box(iron, side * 43, 18, 37, 9, 23, 93, 3)
    m.box(black, side * 47, 18, 31, 2, 9, 51, 2)
    for (let j = 0; j < 8; j++)
      m.box(slot === 1 ? copper : metal, side * 48, 19, 7 + j * 6, 1.8, 6, 2, 0, [0.37, 0, 0])
    for (let j = 0; j < 4; j++) m.box(metal, side * 47, 20, 61 + j * 6, 1.5, 13, 2, 0, [0.38, 0, 0])
    m.screw(side * 47.5, 19, -1, 'left', 0.65)
    m.screw(side * 47.5, 19, 84, 'left', 0.65)
  }
  panel(root, markings(spec), -46.4, -14, 42, 87, 18.3, 0, -PI / 2)
  if (slot === 0) {
    m.shell(carbon, 0, 0, [
      [49, 71, 15, 3, 37],
      [61, 83, 21, 6, 37],
      [95, 79, 19, 4, 36],
      [111, 66, 16, 4, 33],
    ])
    m.box(black, 0, 46, 75, 48, 4, 40, 2)
    for (let j = 0; j < 5; j++) m.box(iron, 0, 48, 60 + j * 7.9, 43, 4, 4, 1)
    m.box(iron, 0, 40, 105, 69, 10, 13, 2)
    for (const s of sides) {
      m.box(metal, s * 34, 42, 79, 9, 10, 50, 3)
      m.screw(s * 29, 45, 104, 'top', 0.77)
      m.screw(s * 34, 47, 65, 'top', 0.65)
    }
    for (let j = 0; j < 7; j++) m.box(black, -14 + j * 4.6, 42, 111.5, 1.6, 5, 1, 0, [0, 0, -0.39])
  } else if (slot === 1) {
    m.shell(spec.enamel, 0, 0, [
      [39, 74, 13, 5, 36],
      [62, 84, 21, 8, 36],
      [116, 80, 20, 7, 35],
      [124, 66, 13, 6, 33],
    ])
    m.box(black, 0, 45, 86, 27, 6, 61, 3, null, 'rubber')
    for (let j = 0; j < 6; j++) m.box(iron, 0, 48, 63 + j * 9, 23, 4, 4, 1)
    for (const s of sides) {
      m.box(iron, s * 29, 43, 78, 13, 9, 46, 3)
      for (const z of [63, 91]) m.screw(s * 29, 48, z, 'top', 0.67)
      m.screw(s * 26, 44, 112, 'top', 0.75)
    }
  } else {
    m.box(iron, 0, 37, 97, 76, 11, 36, 4)
    m.box(spec.enamel, 0, 41, 113, 73, 10, 13, 4)
    for (const s of sides) {
      m.box(black, s * 31, 44, 82, 14, 10, 60, 3)
      for (let j = 0; j < 7; j++) m.box(metal, s * 31, 48, 61 + j * 7, 13, 4, 3, 1)
      m.screw(s * 26, 46, 112, 'top', 0.63)
    }
  }
  m.shell(slot === 1 ? spec.enamel : carbon, 0, 0, [
    [cz - 38, 87, 71, 10, -2],
    [cz - 25, 88, 75, 10, -2],
    [cz - 11, 80, 69, 7, -2],
    [cz - 3, 73, 60, 7, -2],
  ])
  m.box(black, 0, -11, cz - 4, 73, 45, 13, 6, null, 'rubber')
  m.box(iron, 0, 13, cz - 6, 69, 27, 9, 5, [-0.26, 0, 0])
  m.box(black, cx, 12, cz - 2, 32, 16, 4, 2, [-0.26, 0, 0], 'rubber')
  m.box(metal, cx, 12, cz - 0.8, 29, 13, 2, 1, [-0.26, 0, 0])
  for (let j = 0; j < 6; j++) m.box(carbon, 0, -5 - j * 4.5, cz + 2.7, 45, 2.2, 2.2, 0.9, null, 'rubber')
  for (const side of sides) {
    m.screw(side * 30, 16, cz - 3, 'rear', 0.65)
    m.screw(side * 29, -16, cz + 2.4, 'rear', 0.87)
  }
  if (slot === 1) {
    for (const side of sides) {
      m.box(black, side * 22.4, 12, cz - 1, 7, 11, 4, 1, [-0.26, 0, 0])
      m.box(0x9c876a, side * 22.4, 13, cz + 1, 2, 6, 1, 0, [-0.26, 0, 0])
    }
  }
  if (slot !== 1) {
    const t = slot === 0 ? 1 : -1
    const x = t * 16
    m.disc(black, x, 12, cz - 1, 8, 8, 4, Z, 'rubber', 22)
    m.disc(iron, x, 12, cz + 0.2, 6.8, 6.8, 4, Z, 'bright', 22)
    m.box(black, x, 12, cz + 2.52, 1.8, 10, 1.3, 0, [0, 0, t * 0.74])
    m.box(0x997347, x - t * 9, 17, cz + 0.72, 1, 4, 0.9, 0, [0, 0, t * 0.52])
    for (let j = 0; j < 13; j++) {
      const a = PI + 0.26 * j
      m.box(
        j % 3 === 0 ? 0x88857a : metal,
        x + 8.85 * cos(a),
        12 + 8.85 * sin(a),
        cz + 1,
        1.5,
        0.63,
        0.5,
        0,
        [0, 0, a],
      )
    }
  }
  const displayAmmo = display(root, spec, slot)
  // Taper the moulded underside around the two palm anchors. The bridge is
  // part of the cell cover and follows each housing's own silhouette.
  for (const z of [40, spec.support]) {
    const forward = z < 0
    const yaw = forward ? [0.23, -0.08, 0.31][slot] : [-0.23, -0.29, -0.32][slot]
    const full = forward ? [101, 94, 96][slot] : 112
    const rot = [yaw, 0, 0],
      w = forward ? 38 : 40
    m.box(iron, 0, -42, z + Math.sin(yaw) * 37, 53, 29, 77, 7, rot)
    m.box(black, 0, -79, z, w, full, 48, 8, rot, 'rubber')
    for (let j = 0; j < 10; j++) {
      const d = 29 - j * 6.49
      m.box(carbon, 0, -79 + d * Math.cos(yaw), z + d * Math.sin(yaw), w + 1.6, 3.6, 48.7, 1.6, rot, 'rubber')
    }
    const tail = full * 0.46
    m.box(iron, 0, -79 - tail * Math.cos(yaw), z - tail * Math.sin(yaw), w + 5, 12, 57, 4, rot)
    m.box(spec.enamel, 0, -83 - tail * Math.cos(yaw), z - tail * Math.sin(yaw), w + 4, 7, 56, 3, rot)
  }
  if (slot === 1) {
    m.box(carbon, 0, -80, -102, 40, 98, 19, 5, [-0.51, 0, 0], 'rubber')
    m.box(iron, 0, -114, -137, 43, 16, 96, 6, [0.15, 0, 0])
    m.box(spec.enamel, 0, -113, -136, 44, 6, 65, 2, [0.15, 0, 0])
  } else if (slot === 0) {
    m.box(iron, 0, -67, -73, 54, 73, 59, 7, [0.14, 0, 0])
    m.box(metal, 0, -87, -75, 55, 6, 60, 2, [0.14, 0, 0])
    m.box(black, 0, -98, -77, 57, 13, 62, 3, [0.14, 0, 0], 'rubber')
    for (let j = 0; j < 4; j++) m.box(black, 0, -67, -94 + j * 12, 55, 27, 5, 1, [0.14, 0, 0])
  } else {
    m.box(spec.enamel, 0, -63, -303, 53, 97, 20, 6, [0.98, 0, 0])
    m.box(iron, 0, -45, -190, 62, 34, 157, 6)
    m.box(metal, 0, -63, -174, 48, 6, 104, 2)
    for (let j = 0; j < 6; j++) m.box(black, 0, -49, -201 + j * 16, 64, 15, 10, 2, [0.24, 0, 0])
  }
  // Asymmetric, removable electric cell. Keep the only luminous accents
  // recessed under its rubber lip so they read as tiny status lamps.
  m.box(black, -43, 0, -40, 15, 78, 79, 8, null, 'rubber')
  m.box(metal, -48, 0, -40, 8, 66, 69, 5)
  m.box(black, -51, 0, -40, 4, 54, 55, 4, null, 'rubber')
  for (let j = 0; j < 5; j++) m.box(copper, -53, 0, -55 + j * 7, 1.5, 9, 3, 0.5)
  const core = new T.Group(),
    rotor = new T.Group()
  root.add(core)
  core.name = 'celda'
  core.position.set(-54, 0, -40)
  core.add(rotor)
  const pulse = materials.halo.clone()
  const c = new Shell(core, { ...materials, halo: pulse }),
    r = new Shell(rotor, materials)
  c.box(iron, 0, 0, 0, 26, 68, 67, 7)
  c.box(black, -8, 0, 0, 17, 72, 71, 7, null, 'rubber')
  c.box(slot === 0 ? carbon : spec.enamel, -14, 0, 0, 14, 64, 64, 6)
  c.box(iron, -20, -2, 0, 7, 45, 59, 5)
  c.box(black, -23, 0, 0, 3, 38, 54, 3, null, 'rubber')
  for (const z of [-25, 25]) {
    for (const y of [-25, 25]) c.screw(-21, y, z, 'left', 0.64)
    c.box(metal, -24, 0, z, 2, 35, 3, 1)
  }
  for (let i = 0; i < 4; i++) c.box(0xffffff, -21, 25, -14 + i * 8, 2, 2.7, 4, 0, null, 'halo')
  for (let i = 0; i < 5; i++) c.box(metal, -24, -13 + i * 6.5, 14, 3, 3, 18, 1, null, 'rubber')
  r.disc(black, -24, 0, -8, 13.3, 13.3, 4, X, 'rubber', 24)
  r.disc(metal, -26, 0, -8, 11.5, 11, 5, X, 'alloy', 18)
  r.disc(iron, -28, 0, -8, 9.8, 9.8, 4, X, 'alloy', 18)
  r.box(spec.trim, -30, 0, -8, 1.4, 3, 12, 0, [0.21, 0, 0])
  c.finish()
  r.finish()
  const dot = optic(m, root, spec, slot)
  const drops = humedad(root, spec, slot)
  drops.name = 'gotas'
  drops.visible = false
  if (dot) {
    dot.name = 'punto'
    dot.material.opacity = 0
  }
  m.finish()
  displayAmmo([28, 7, 5][slot], [28, 7, 5][slot], -1)
  pulse.color.setHex(spec.color)
  return { root, core, rotor, displayAmmo, spec, dot, pulse, drops }
}

// The shared articulated hand mesh belongs only to this layer.
export function guantes(hands, materials) {
  const fabric = (g, glove) => {
    const { color, position } = g.attributes,
      uv = []
    for (let i = 0; i < position.count; i++) {
      const red = color.getX(i)
      if (glove || red > color.getZ(i) * 2) {
        const y = 0.025 + 0.044 * red
        color.setXYZ(i, y * 1.06, y, y * 0.92)
      }
      uv.push(
        9 * (position.getX(i) + position.getZ(i) * 0.77),
        9 * (position.getY(i) + position.getZ(i) * 0.33),
      )
    }
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  }
  for (const hand of hands) {
    const { palm, arm, s } = hand
    hand.put('wheel', V(), new T.Quaternion(), V(0, 0, 1))
    if (s < 0) fabric(palm.geometry, true)
    fabric(arm.geometry, false)
    palm.material = arm.material = materials.cloth
    const pads = new T.Group()
    pads.scale.setScalar(0.001)
    palm.add(pads)
    const p = new Shell(pads, materials)
    p.box(black, 0, -15, 15, 61, 39, 13, 6, null, 'rubber')
    p.box(carbon, 0, -15, 20, 50, 32, 6, 3, null, 'rubber')
    for (let i = 0; i < 4; i++) {
      p.box(iron, -29 + i * 20, 11, 13, 19, 22, 12, 5, [0, 0.11 * (i - 1.5), 0], 'rubber')
      p.box(i % 2 ? iron : 0x56544e, -12 + 8 * i, -15, 23, 4, 12, 1, 0, [0, 0, -0.4])
      for (let k = 0; k < 3; k++) p.box(carbon, -29 + i * 20, 4 + k * 6, 19, 11, 1.8, 2, 0.7, null, 'rubber')
    }
    for (const direction of sides)
      for (let k = 0; k < 10; k++)
        p.box(0x817464, -22 + k * 5, -15 + direction * 14.5, 23, 3, 0.7, 0.7, 0, null, 'cloth')
    p.finish()
    const band = new T.Group()
    arm.add(band)
    band.scale.setScalar(0.001)
    const cuff = new Shell(band, materials)
    const center = s < 0 ? -84 : -64
    for (const d of [-15, -10, 10, 15]) {
      const radius = 44 - 0.17 * d
      cuff.add(
        new T.CylinderGeometry(radius - 0.25, radius + 0.25, Math.abs(d) === 10 ? 1 : 3, 40).scale(
          1,
          1,
          0.83,
        ),
        Math.abs(d) === 10 ? 0x8a8f92 : iron,
        0,
        center + d,
        0,
        null,
        'rubber',
      )
    }
    if (s < 0) {
      const r = [0, 0.29, 0]
      cuff.box(black, 42, center, -13, 6, 21, 40, 3, r, 'rubber')
      cuff.box(metal, 45, center, -14, 2, 18, 36, 1, r, 'cloth')
      for (const j of [-1, 0, 1])
        cuff.box(j === 0 ? ice : 0x6eaed6, 46.5, center + j * 5, -14, 1, 5, 32, 0, r, 'cloth')
      cuff.disc(0xffc456, 47, center, -14, 2.12, 2.12, 2, X, 'alloy', 16)
      for (let i = 0; i < 7; i++)
        for (const dy of [-1, 1])
          cuff.box(silver, 44 + i * 1.36, center + dy * 8, -28 + i * 4.54, 1, 1, 2, 0, r, 'cloth')
    }
    for (let j = 0; j < 3; j++)
      cuff.add(
        new T.CylinderGeometry(43 + j, 42 + j, 5, 36).scale(1, 1, 0.84),
        j === 1 ? iron : carbon,
        0,
        center - 22 - j * 6,
        0,
        [0.034 * j, 0, -0.057],
        'cloth',
      )
    cuff.finish()
    hand.grip = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(V(0, -s, 0), V(0, 0, -1), V(s, 0, 0)),
    )
  }
}
