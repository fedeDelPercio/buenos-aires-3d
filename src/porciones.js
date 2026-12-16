import * as T from 'three'

// Local metres. The cup pivots at the grip, the slice at its outer crust.
const tau = 2 * Math.PI
const clamp = (x) => Math.max(0, Math.min(1, x))
const maps = new Map()

function texture(name, w, h, paint) {
  if (maps.has(name)) return maps.get(name)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  let seed = 1932
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const spot = (x, y, a, b, fill, tilt = 0) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.ellipse(x, y, a, b, tilt, 0, tau)
    ctx.fill()
  }
  paint(ctx, w, h, rand, spot)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  maps.set(name, tex)
  return tex
}

function mesh(parent, geo, color, map = null, gloss = 0) {
  const material = new T.MeshPhongMaterial({
    side: T.DoubleSide,
    color,
    map,
    specular: new T.Color(gloss, gloss, gloss),
    shininess: 33,
  })
  const result = new T.Mesh(geo, material)
  parent.add(result)
  return result
}

function paperCup(c, w, h, rnd, spot) {
  const ink = '#fff2d3'
  c.fillStyle = '#80201c'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 7000; i++)
    spot(w * rnd(), h * rnd(), 1.3, 0.6, i % 2 ? '#ffcb9f18' : '#1f10101f', 2 * rnd())
  c.fillStyle = ink
  for (const y of [24, 36, h - 27, h - 40]) c.fillRect(0, y, w, y === 36 || y === h - 40 ? 3 : 7)
  // Two impressions on opposite sides of the paper.
  for (const x of [0, w / 2, w]) {
    c.save()
    c.translate(x, 0)
    c.fillStyle = ink
    c.textAlign = 'center'
    c.font = 'bold 67px Georgia, serif'
    c.fillText('CAFÉ', 0, 226)
    c.font = 'bold 31px Arial, sans-serif'
    c.fillText('C O R R I E N T E S', 0, 273)
    c.font = '20px Arial, sans-serif'
    c.fillText('BUENOS AIRES', 0, 312)
    c.beginPath()
    c.moveTo(-10, 144)
    c.lineTo(-5, 67)
    c.lineTo(0, 57)
    c.lineTo(5, 67)
    c.lineTo(10, 144)
    c.fill()
    for (let side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const a = -0.16 - i * 0.21
        c.save()
        c.scale(side, 1)
        c.translate(0, 146)
        c.rotate(a)
        c.fillRect(30, -1, i % 2 ? 21 : 33, 2)
        c.restore()
      }
      c.fillRect(side * 67 - 48, 142, 96, 2)
      c.fillRect(side * 141 - 26, 305, 52, 1.5)
    }
    c.restore()
  }
}

function crema(c, w, h, rnd, spot) {
  const r = w / 2
  const g = c.createRadialGradient(r, r, 16, r, r, r)
  g.addColorStop(0, '#ebb677')
  g.addColorStop(0.59, '#be6b32')
  g.addColorStop(0.85, '#683016')
  g.addColorStop(0.96, '#d49958')
  g.addColorStop(1, '#69391f')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 650; i++) {
    const t = rnd() * tau,
      k = r * (0.6 + rnd() * 0.38)
    spot(r + k * Math.cos(t), r + k * Math.sin(t), rnd() * 4.5, rnd() * 1.7, '#ffdaad3d', t + 1.57)
  }
  c.save()
  c.translate(r, r)
  c.rotate(-0.42)
  // Drag the milk through a stack of crema leaves.
  for (let i = 0; i < 9; i++) {
    const y = 58 - 15 * i,
      a = 107 - i * 9
    c.fillStyle = i < 3 ? '#f6d39a' : '#fff1cd'
    c.beginPath()
    c.moveTo(0, y + 37)
    for (const s of [1, -1]) {
      c.bezierCurveTo(s * a, y + 27, s * a * 1.22, y - 39, s * a * 0.91, y - 50)
      c.bezierCurveTo(s * a * 0.5, y - 58, s * a * 0.84, y + 8, 0, y + 25)
    }
    c.fill()
  }
  c.fillStyle = '#fff1cd'
  c.beginPath()
  c.moveTo(0, -60)
  c.bezierCurveTo(-73, -102, -25, -150, 0, -110)
  c.bezierCurveTo(25, -150, 73, -102, 0, -60)
  c.fill()
  spot(0, 9, 5, 114, '#fff1cd')
  c.restore()
  for (let i = 0; i < 1150; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      a = 0.45 + rnd() ** 4 * 3
    spot(x, y, a, a, '#43200748')
    spot(x - a / 4, y - a / 4, a * 0.65, a * 0.65, '#fff6d483')
  }
}

function cafe(group) {
  mesh(
    group,
    new T.CylinderGeometry(0.043, 0.033, 0.112, 48, 1, true, -Math.PI),
    0xffffff,
    texture('cafe', 1024, 384, paperCup),
    0.025,
  )
  const inside = new T.LatheGeometry(
    [
      [0, -0.057],
      [0.033, -0.057],
      [0.0334, -0.056],
      [0.033, -0.054],
      [0, -0.054],
      [0.031, -0.054],
      [0.0417, 0.055],
      [0.043, 0.056],
    ].map(([x, y]) => new T.Vector2(x, y)),
    48,
  )
  mesh(group, inside, 0xe3cdb0)
  const rim = mesh(group, new T.TorusGeometry(0.043, 0.00172, 9, 56), 0xfff8e8, null, 0.044)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.056
  const liquid = mesh(group, new T.CircleGeometry(1, 56), 0xffffff, texture('crema', 384, 384, crema), 0.105)
  liquid.rotation.x = -Math.PI / 2
  group.userData.consumo = (amount) => {
    liquid.position.y = 0.046 - 0.099 * clamp(amount)
    liquid.scale.setScalar(0.0311 + (0.0107 * (liquid.position.y + 0.054)) / 0.109)
    liquid.visible = amount < 1
  }
}

function muzza(c, w, h, rnd, spot) {
  c.fillStyle = '#ffe195'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 420; i++) {
    const x = w * rnd(),
      y = h * rnd(),
      a = 7 + 31 * rnd()
    spot(x, y, a, a * 0.76, ['#f19b256b', '#fffbd179', '#ffffe160', '#de711432'][i % 4], rnd() * tau)
  }
  // Blisters: caramel, toasted cheese and a tiny, oily highlight.
  for (let i = 0; i < 160; i++) {
    const x = w * rnd(),
      y = h * rnd(),
      a = rnd() ** 2 * 16 + 2,
      b = a * (0.45 + rnd() * 0.43)
    const angle = rnd() * tau
    spot(x, y, a * 1.8, b * 1.65, '#ffb3226e', angle)
    spot(x, y, a * 1.18, b * 1.14, '#ee8124ae', angle)
    spot(x + 1, y, a * 0.75, b * 0.79, i % 4 ? '#bd5416ae' : '#873208ec', angle)
    spot(x - a * 0.7, y - b * 0.64, a * 0.53, b * 0.14, '#ffffdcac', angle)
  }
  for (let i = 0; i < 510; i++) {
    const x = w * rnd(),
      y = h * rnd()
    spot(
      x,
      y,
      0.5 + rnd() * 3.8,
      0.5 + rnd() * 1.1,
      ['#522b04b4', '#414411', '#7d721e', '#fffdda'][i % 4],
      rnd() * tau,
    )
  }
  const x = w * (0.5 - 0.011 / 0.15),
    y = h * (1 - 0.071 / 0.202)
  const shade = c.createRadialGradient(x, y, 4, x, y, 34)
  shade.addColorStop(0, '#512907cf')
  shade.addColorStop(0.57, '#7e3f1486')
  shade.addColorStop(1, '#8a492300')
  spot(x, y, 34, 34, shade)
}

function pan(c, w, h, rnd, spot) {
  const g = c.createLinearGradient(0, 0, 0, h)
  for (const [u, col] of [
    [0, '#fff3be'],
    [0.2, '#ffdf85'],
    [0.28, '#ce3e0b'],
    [0.36, '#a22605'],
    [0.39, '#e3974a'],
    [0.47, '#ffe2a1'],
    [0.82, '#e9a155'],
    [0.94, '#ad5020'],
    [1, '#733112'],
  ])
    g.addColorStop(u, col)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 550; i++) {
    const a = rnd() ** 3 * 4 + 0.36
    spot(w * rnd(), h * (0.39 + rnd() * 0.52), a * 1.24, a, '#64210377', rnd() * 0.62)
  }
}

function borde(c, w, h, rnd, spot) {
  c.fillStyle = '#cb6824'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 1600; i++) {
    const a = 1 + rnd() ** 3 * 16
    spot(
      w * rnd(),
      h * rnd(),
      a,
      a * 0.62,
      ['#ffcd7583', '#82340999', '#48150070', '#f99d33a3'][i % 4],
      rnd() - 0.5,
    )
  }
}

function papel(c, w, h, rnd, spot) {
  c.fillStyle = '#fff6dd'
  c.fillRect(0, 0, w, h)
  for (let x = 1; x < w; x += 8) for (let y = 1; y < h; y += 8) spot(x, y, 1.1, 1.1, '#a3703d35')
  c.fillStyle = '#ac2620'
  for (const y of [h - 7, h - 14, h - 50]) c.fillRect(0, y, w, 2)
  c.font = 'italic bold 31px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('PIZZERÍA   GÜERRÍN   •   1932', w / 2, h - 20)
}

// Indexed parametric grids keep crust, cut faces and melted cheese continuous.
// A bite advances the edge over the same texture coordinates, keeping the grip fixed.
function grid(group, cols, rows, material, gloss, point) {
  const geo = new T.BufferGeometry()
  const count = (cols + 1) * (rows + 1)
  const pos = new T.BufferAttribute(new Float32Array(3 * count), 3)
  const uv = new T.BufferAttribute(new Float32Array(2 * count), 2)
  const indices = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const k = j * (cols + 1) + i,
        next = k + cols + 1
      indices.push(k, k + 1, next, next, k + 1, next + 1)
    }
  geo.setAttribute('position', pos)
  geo.setAttribute('uv', uv)
  geo.setIndex(indices)
  mesh(group, geo, 0xffffff, material, gloss)
  return (amount) => {
    let k = 0
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, u, v] = point(i / cols, j / rows, amount)
        pos.setXYZ(k, x, y, z)
        uv.setXY(k++, u, v)
      }
    pos.needsUpdate = uv.needsUpdate = true
    geo.computeVertexNormals()
    if (geo.boundingBox) geo.computeBoundingBox()
    geo.computeBoundingSphere()
  }
}

function pizza(group) {
  const cheese = texture('muzza', 384, 512, muzza)
  const cut = texture('pan', 512, 80, pan)
  const crust = texture('borde', 384, 96, borde)
  const napkin = texture('papel', 512, 256, papel)
  const shape = (u, v, f) => {
    const s = u * 2 - 1
    const bite = 0.043 * Math.cos(s * 5.2) + 0.009 * Math.sin(s * 36)
    const d = v * (0.984 - f * 0.86 - Math.min(1, f * 8) * bite)
    const x = s * 0.0725 * (1 - d)
    const z = -0.2 * d - 0.013 * s * s * (1 - d)
    const base = 0.002 + 0.0016 * s * s - d ** 3 * 0.015
    const top =
      base +
      0.023 +
      0.0014 * Math.sin(x * 278 + z * 138) +
      0.0012 * Math.cos(z * 245 - x * 63) +
      0.0005 * Math.sin(z * 657 + x * 580)
    return { x, z, base, top }
  }
  const surfaces = []
  surfaces.push(
    grid(group, 20, 29, cheese, 0.185, (u, v, f) => {
      const { x, z, top } = shape(u, v, f)
      return [x, top, z, 0.5 + x / 0.15, -z / 0.202]
    }),
  )
  surfaces.push(
    grid(group, 6, 15, crust, 0.013, (u, v, f) => {
      const { x, z, base } = shape(u, v, f)
      return [x, base, z, 0.5 + x / 0.15, -z / 0.202]
    }),
  )
  for (let edge = 0; edge < 4; edge++) {
    const lateral = edge < 2
    surfaces.push(
      grid(group, lateral ? 29 : 20, 6, cut, 0.064, (u, v, f) => {
        const { x, z, base, top } = lateral ? shape(edge, u, f) : shape(u, edge - 2, f)
        const bulge = Math.sin(v * Math.PI) * (0.0009 + 0.0012 * Math.sin(u * 19) ** 2)
        return [
          x + (lateral ? (edge * 2 - 1) * bulge : 0),
          base + v * (top - base),
          z,
          lateral ? -z / 0.202 : 0.5 + x / 0.15,
          v,
        ]
      }),
    )
  }
  grid(group, 35, 15, crust, 0.055, (u, v) => {
    const s = u * 2 - 1,
      a = tau * v
    const r = (0.012 + 0.001 * Math.cos(44 * u) + 0.0012 * Math.sin(19 * u)) * (1 - 0.41 * Math.abs(s) ** 13)
    return [0.071 * s, 0.018 + r * Math.sin(a), -0.009 - 0.013 * s * s + r * Math.cos(a), u, v]
  })(0)
  grid(group, 18, 10, napkin, 0.008, (u, v) => {
    const s = u * 2 - 1,
      t = v * 2 - 1
    return [
      s * (0.079 - 0.013 * v) + 0.004 * t,
      -0.001 - 0.014 * s ** 6 + 0.0011 * Math.sin(27 * u - 3 * v),
      0.021 - v * 0.088 + 0.005 * s,
      u,
      v,
    ]
  })(0)
  const olive = new T.Group()
  group.add(olive)
  olive.position.set(-0.011, 0.031, -0.071)
  olive.rotation.z = 0.31
  olive.rotation.x = 0.56
  const oliveSkin = new T.LatheGeometry(
    [
      [0.0027, 0.0067],
      [0.0038, 0.0073],
      [0.0056, 0.0067],
      [0.0081, 0.0039],
      [0.0092, 0],
      [0.008, -0.004],
      [0.005, -0.007],
      [0.002, -0.0075],
    ].map(([x, y]) => new T.Vector2(x, y)),
    20,
  )
  mesh(olive, oliveSkin, 0x77721d, null, 0.22)
  mesh(olive, new T.CylinderGeometry(0.0028, 0.0026, 0.013, 16), 0x30240c)
  let previous = -1
  group.userData.consumo = (amount) => {
    const fraction = Math.round(clamp(amount) * 48) / 48
    if (fraction === previous) return
    previous = fraction
    for (const update of surfaces) update(fraction)
    olive.scale.setScalar(clamp((0.73 - fraction) * 25))
    olive.visible = fraction < 0.73
  }
}

export function porcion(tipo) {
  const group = new T.Group()
  group.name = tipo === 'pizza' ? 'Muzzarella al molde' : 'Cortado'
  if (tipo === 'pizza') pizza(group)
  else cafe(group)
  group.userData.consumo(0)
  return group
}

// The shop uses a separate lighting model. Bake the warm counter lights into
// vertex colours and combine every tray into just four material batches.
export function mostrador(scene, centerX, level, places) {
  function batch(map = null) {
    const positions = [],
      colors = [],
      uv = [],
      indices = []
    const tint = new T.Color()
    return {
      strip(cols, rows, point) {
        for (let j = 0; j <= rows; j++)
          for (let i = 0; i <= cols; i++) {
            const [x, y, z, col, light, u = 0, v = 0] = point(i / cols, j / rows, j)
            const k = positions.length / 3
            positions.push(x, y, z)
            tint.setHex(col).multiplyScalar(light)
            colors.push(tint.r, tint.g, tint.b)
            uv.push(u, v)
            if (i && j) indices.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2)
          }
      },
      finish() {
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
        g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
        g.setIndex(indices)
        const o = new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide }))
        o.layers.set(1)
        o.name = 'Güerrín · mostrador'
        scene.add(o)
      },
    }
  }
  const metal = batch()
  const dough = batch(texture('pan', 512, 80, pan))
  const cheese = batch(texture('muzza', 384, 512, muzza))
  const rim = batch(texture('borde', 384, 96, borde))
  const tray = [
    [0.204, 0.001, 0x492d1b],
    [0.221, 0.002, 0x594132],
    [0.224, 0.008, 0x817163],
    [0.224, 0.012, 0xe4c99e],
    [0.222, 0.014, 0xffe7bf],
    [0.22, 0.012, 0x5c493f],
    [0.213, 0.007, 0x967862],
    [0.201, 0.006, 0x473025],
    [0, 0.006, 0x746154],
  ]
  const olive = [
    [0.006, 0, 0x3c3009],
    [0.0097, 0.005, 0x584611],
    [0.0092, 0.011, 0x898023],
    [0.005, 0.016, 0xb1a43a],
    [0.003, 0.016, 0x847421],
    [0.0026, 0.012, 0x312808],
    [0, 0.011, 0x2e1e07],
  ]
  places.forEach((z0, n) => {
    const x0 = centerX + 0.087 * Math.cos(4 * n)
    metal.strip(48, tray.length - 1, (s, v, j) => {
      const a = s * tau,
        [r, h, color] = tray[j]
      const glint = 0.65 + 0.26 * Math.cos(3 * a) + 0.64 * Math.pow(Math.sin(5 * a), 8)
      return [x0 + r * Math.cos(a), level + h, z0 + r * Math.sin(a), color, glint]
    })
    // Vary the presentation and expose the cut sides of partially served pies.
    for (let i = 0; i < 8; i++) {
      if ((n % 3 === 1 && i === 0) || (n % 3 === 2 && (i === 1 || i === 2))) continue
      const a = (i * tau) / 8 + 0.19 * Math.sin(2 * n)
      const px = (r, b) => x0 - r * Math.cos(a + b),
        pz = (r, b) => z0 + r * Math.sin(a + b)
      const radius = (s) => 0.196 + 0.002 * Math.sin(i * 7 + s * 5 + n)
      const angle = (s) => (s - 0.5) * 0.77
      const height = (r, b) =>
        level + 0.032 + 0.002 * Math.sin(130 * r + 41 * b + n) + 0.001 * Math.cos(60 * b - i)
      const warmth = [0xfff9ee, 0xffe6be, 0xfff9da][n % 3]
      cheese.strip(6, 6, (s, v) => {
        const r = 0.004 + v * (radius(s) - 0.004),
          b = angle(s)
        const light = 0.9 + 0.09 * Math.sin(32 * b + 95 * r + i) - 0.18 * Math.abs(2 * s - 1) ** 9
        return [
          px(r, b),
          height(r, b),
          pz(r, b),
          warmth,
          light,
          0.5 + (r * Math.sin(b)) / 0.153,
          (0.196 - r * Math.cos(b)) / 0.202,
        ]
      })
      for (const side of [0, 1])
        dough.strip(6, 1, (s, v) => {
          const r = 0.004 + s * (radius(side) - 0.004),
            b = angle(side)
          return [
            px(r, b),
            level + 0.006 + v * (height(r, b) - level - 0.006),
            pz(r, b),
            0xffdfc3,
            0.74,
            s,
            v,
          ]
        })
      rim.strip(8, 5, (s, v) => {
        const q = v * 4.69,
          b = angle(s)
        const r = radius(s) + 0.009 * Math.sin(q) - 0.007 * v
        const y = level + 0.006 + 0.033 * (0.5 - 0.5 * Math.cos(q)) + 0.002 * Math.sin(i + s * 9)
        return [px(r, b), y, pz(r, b), 0xffebb6, 0.42 + 0.58 * (0.5 - 0.5 * Math.cos(q)), s, v]
      })
      const ox = px(0.125, -0.086),
        oz = pz(0.125, -0.086),
        oy = height(0.125, -0.086) - 0.002
      metal.strip(10, olive.length - 1, (u, v, j) => {
        const b = u * tau,
          [r, h, color] = olive[j]
        const glare = j === 2 || j === 3 ? Math.max(0, -Math.cos(b + 0.42)) ** 12 : 0
        return [ox + r * Math.cos(b) + 0.003 * v, oy + h, oz + r * Math.sin(b), color, 0.83 + 0.76 * glare]
      })
      if (n % 3 === 2) {
        // Wrinkled strips of roasted red pepper tucked beside the olives.
        metal.strip(8, 3, (s, v) => {
          const r = 0.047 + 0.116 * s,
            b = 0.17 + 0.045 * Math.sin(tau * s) + (0.012 * (v - 0.5)) / r
          const color = [0x8e2310, 0xd93612, 0xf47030, 0xa5210a][Math.round(v * 3)]
          return [px(r, b), height(r, b) + 0.002 + 0.0018 * Math.sin(v * Math.PI), pz(r, b), color, 1]
        })
      }
    }
  })
  for (const layer of [metal, cheese, dough, rim]) layer.finish()
}
