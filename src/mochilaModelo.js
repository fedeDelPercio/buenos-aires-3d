import { T, textures } from './engine.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI, abs } = Math
const tau = PI * 2
const prototypes = []
const point = (...p) => new T.Vector3(...p)

// Each square of the atlas covers the convex face of one pin. Keep the source
// logo upright and unmodified, with white clearance around the longest strokes.
function canvasMap(size, detail) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size * 2
  const c = canvas.getContext('2d')
  c.scale(size / 1024, size / 1024)
  const paint = (d, color) => {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  const stroke = (d, color, width) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(d))
  }
  const badge = (i, background, draw) => {
    c.save()
    c.translate((i % 2) * 512 + 256, Math.floor(i / 2) * 512 + 256)
    c.fillStyle = background
    c.fillRect(-256, -256, 512, 512)
    draw()
    const edge = c.createRadialGradient(0, 0, 208, 0, 0, 256)
    edge.addColorStop(0, '#100f1700')
    edge.addColorStop(0.81, '#100f1720')
    edge.addColorStop(1, '#070a0f71')
    c.fillStyle = edge
    c.fillRect(-256, -256, 512, 512)
    // Lacquer catches a curved highlight independently of the printed ink.
    stroke('M-214 -95 A235 235 0 0 1 -60 -227', '#ffffff66', 7)
    stroke('M85 219 A235 235 0 0 0 158 173', '#ffffff35', 4)
    c.restore()
  }
  badge(0, '#ffffff', () => {
    c.imageSmoothingQuality = 'high'
    c.drawImage(textures.piojos.image, -239, -239, 478, 478)
  })
  badge(1, '#dc271d', () => {
    const red = c.createLinearGradient(-114, -200, 149, 212)
    red.addColorStop(0, '#f76331')
    red.addColorStop(0.48, '#d91c12')
    red.addColorStop(1, '#96101d')
    c.fillStyle = red
    c.fillRect(-256, -256, 512, 512)
    c.save()
    c.rotate(-0.24)
    const script = [
      'M-160 56 Q-141 -22 -113 -103 M-174 -81 C-49 -161 -17 -50 -122 37 Q-183 89 -186 37',
      'M-52 -31 Q-99 103 -9 -39 L-27 22 Q-25 47 7 13',
      'M8 122 Q34 -106 104 -113 Q125 -111 101 -74 M-1 -8 L84 -23',
      'M87 110 Q118 -103 174 -104 Q203 -104 179 -67 M91 -7 L185 -18',
    ]
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (const [color, width] of [
      ['#181517', 44],
      ['#ffe15b', 24],
    ]) {
      for (const d of script) stroke(d, color, width)
      stroke('M-179 100 Q-33 46 163 57', color, width * 0.66)
    }
    c.restore()
  })
  badge(2, '#090a0e', () => {
    c.save()
    c.rotate(-0.06)
    c.textAlign = 'center'
    c.font = 'italic 700 70px Georgia, serif'
    c.fillStyle = '#f7f2e9'
    c.fillText('Pink Floyd', 0, -105, 371)
    c.restore()
    paint('M-252 81 L-32 24 L-32 34 L-252 93Z', '#f9fcff')
    paint('M-38 26 L40 39 L85 75 L-36 37Z', '#424651')
    const colors = ['#ec3935', '#f8842e', '#f9da52', '#59bf55', '#36b2d8', '#6653c5']
    colors.forEach((col, i) => {
      const a = 6 + i * 5
      const b = 23 + i * 17
      paint('M36 ' + a + ' L256 ' + b + ' v18 L36 ' + (a + 6) + ' Z', col)
    })
    stroke('M-113 151 L-10 -39 L98 151Z', '#eef1e9', 14)
    stroke('M-102 144 L-10 -23 L87 144Z', '#9199a5', 3)
  })
  badge(3, '#361a14', () => {
    let seed = 19
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 720; i++) {
      c.fillStyle = i % 2 ? '#bd542966' : '#0a08085f'
      c.fillRect(rnd() * 512 - 256, rnd() * 512 - 256, 6 + rnd() * 27, 3 + rnd() * 14)
    }
    c.save()
    c.rotate(-0.09)
    c.textAlign = 'center'
    c.lineJoin = 'bevel'
    c.fillStyle = '#faf9ea'
    c.strokeStyle = '#131013'
    c.lineWidth = 32
    c.font = '1000 120px Arial, sans-serif'
    for (const [text, y, width] of [
      ['LINKIN', -7, 418],
      ['PARK', 96, 339],
    ]) {
      c.strokeText(text, 0, y, width)
      c.fillText(text, 0, y, width)
      c.fillText(text, 2, y, width)
    }
    c.restore()
    paint('M-118 136 H118 L0 156Z', '#e6dbbc')
  })
  badge(4, '#6aafda', () => {
    c.fillStyle = '#fff'
    c.fillRect(-256, -87, 512, 174)
    for (let i = 0; i < 32; i++) {
      c.rotate(tau / 32)
      paint('M-5 25 L0 ' + (i % 2 ? 59 : 74) + ' L5 25Z', '#e6a633')
    }
    c.fillStyle = '#ffc94c'
    c.beginPath()
    c.arc(0, 0, 32, 0, tau)
    c.fill()
  })
  badge(5, '#a31319', () => {
    paint('M0 -199 48 -62 190 -60 74 24 122 162 0 78 -122 162 -74 24 -190 -60 -48 -62Z', '#f7edcc')
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = detail ? 8 : 2
  return map
}

function weaveMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const ctx = c.getContext('2d')
  const pixels = ctx.createImageData(512, 512)
  let seed = 1988
  for (let i = 0; i < pixels.data.length; i += 4) {
    const x = (i >> 2) % 512,
      y = i >> 11
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const v = 207 + 27 * sin(((x + y) * PI) / 2) + (seed / 4294967296 - 0.5) * 45
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v
    pixels.data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

function build(detail) {
  const group = new T.Group()
  group.name = 'Los Piojos · Ritual'
  const mats = new Map(),
    batches = new Map()
  const fabric = 0x191b20,
    edge = 0x090a0e,
    web = 0x1b1c20,
    steel = 0xa7a5a1,
    nickel = 0x635d55
  const atlas = canvasMap(detail ? 1024 : 256, detail)
  const stamped = -1
  const weave = detail ? weaveMap() : null
  function material(color) {
    if (mats.has(color)) return mats.get(color)
    const polished = color === steel || color === nickel
    const woven = color === fabric || color === web
    const m = {
      color: color === stamped ? 0xffffff : color,
      map: color === stamped ? atlas : woven ? weave : null,
    }
    const res = detail
      ? new T.MeshPhongMaterial({
          ...m,
          shininess: polished ? 52 : color === stamped ? 59 : 10,
          specular: polished ? 0xbbb4ad : color === stamped ? 0x636365 : 0x0c0c0e,
        })
      : new T.MeshBasicMaterial(m)
    mats.set(color, res)
    return res
  }
  function add(geo, color, x = 0, y = 0, z = 0, rz = 0) {
    if (rz) geo.rotateZ(rz)
    geo.translate(x, y, z).scale(0.001, 0.001, 0.001)
    if (!batches.has(color)) batches.set(color, [])
    batches.get(color).push(geo.index ? geo.toNonIndexed() : geo)
  }
  const box = (color, x, y, z, w, h, d, r = 0) =>
    add(r ? new RoundedBoxGeometry(w, h, d, detail ? 3 : 1, r) : new T.BoxGeometry(w, h, d), color, x, y, z)
  const cord = (color, path, r = 1.5, n = 22) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map((p) => point(...p))), n, r, detail ? 8 : 4), color)
  function decal(geo, x, y, z, sx, sy, sw, sh, rz = 0) {
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (sx + uv.getX(i) * sw) / 1024, 1 - (sy + (1 - uv.getY(i)) * sh) / 2048)
    add(geo, stamped, x, y, z, rz)
  }
  // Outer shell, raised front compartment and gusseted bottom pocket.
  box(fabric, 0, -13, -20, 304, 430, 116, 54)
  box(edge, 0, 40, 22, 279, 280, 50, 24)
  box(fabric, 0, 44, 30, 273, 256, 45, 22)
  box(edge, 0, -132, 36, 285, 186, 89, 34)
  box(web, 0, -129, 50, 277, 175, 78, 32)
  function pin(i, x, y, z, radius, angle = 0) {
    const n = detail ? (i === 0 ? 84 : 52) : 20
    const height = Math.max(2.3, radius * 0.084)
    const face = new T.RingGeometry(0, radius, n, detail ? 10 : 3)
    const { position, normal } = face.attributes
    for (let j = 0; j < position.count; j++) {
      const u = position.getX(j) / radius,
        v = position.getY(j) / radius
      position.setZ(j, height * (1 - u * u - v * v))
      const slope = point((2 * height * u) / radius, (2 * height * v) / radius, 1).normalize()
      normal.setXYZ(j, slope.x, slope.y, slope.z)
    }
    add(new T.CylinderGeometry(radius + 1, radius + 1.5, 3.2, n).rotateX(PI / 2), edge, x, y, z + 1.15)
    if (detail) add(new T.TorusGeometry(radius, 1, 6, n), steel, x, y, z + 2.7)
    decal(face, x, y, z + 3, (i % 2) * 512 + 2, Math.floor(i / 2) * 512 + 2, 508, 508, angle)
  }
  pin(0, 0, 65, 52.5, 85)
  pin(4, -94, 4, 52.5, 21, -0.15)
  pin(5, 94, 127, 52.5, 20, 0.13)
  pin(1, -73, -119, 89, 33, -0.29)
  pin(2, -2, -145, 89, 38, -0.13)
  pin(3, 72, -122, 89, 33, 0.17)
  for (let s of [-1, 1]) {
    box(web, s * 150, -111, -13, 36, 166, 108, 17)
    box(edge, s * 151, -39, -13, 37, 19, 108, 8)
    box(edge, s * 73, -13, -83, 54, 299, 19, 8)
    box(fabric, s * 73, -13, -92, 42, 269, 8, 3)
    if (detail) {
      box(nickel, s * 73, -128, -98, 52, 18, 6, 2)
      box(edge, s * 73, -128, -101, 40, 10, 2)
      for (const dx of [-19, 19]) box(0x595955, s * 73 + dx, -4, -96.2, 1, 240, 1)
      cord(
        edge,
        [
          [s * 95, 133, -77],
          [s * 77, 168, -72],
          [s * 58, 180, -53],
        ],
        10,
        10,
      )
      cord(
        edge,
        [
          [s * 70, -142, -86],
          [s * 98, -179, -67],
          [s * 125, -182, -52],
        ],
        7,
        9,
      )
      for (let j = 0; j < 4; j++) box(edge, s * 166, -76 - 26 * j, -11, 4, 8, 83, 1)
    }
  }
  for (let i = 0; i < (detail ? 3 : 1); i++) {
    const z = -31 + i * 6
    cord(
      edge,
      [
        [-43, 196, z],
        [-37, 214, z],
        [-15, 224, z],
        [15, 224, z],
        [37, 214, z],
        [43, 196, z],
      ],
      5,
    )
  }
  if (detail) {
    box(edge, 0, -208, -16, 278, 42, 109, 19)
    cord(
      edge,
      [
        [-131, -34, 43],
        [-134, 118, 43],
        [-114, 157, 43],
        [0, 166, 43],
        [114, 157, 43],
        [134, 118, 43],
        [131, -34, 43],
      ],
      3.5,
      64,
    )
    // Twin teeth tracks, separate sliders and hollow metal zipper pulls.
    for (const y of [-53, -59]) {
      cord(
        edge,
        [
          [-137, y - 20, 57],
          [-111, y, 75],
          [0, y + 1, 78],
          [111, y, 75],
          [137, y - 20, 57],
        ],
        4.5,
        42,
      )
      for (let j = -28; j <= 28; j++)
        box(nickel, j * 4, y + 1, 82 - Math.pow(abs(j) / 28, 4) * 3, 2.2, 2, 1.8)
    }
    const zipper = [
      [-152, -33, 0],
      [-150, 101, 0],
      [-131, 168, 0],
      [-92, 192, 0],
      [0, 201, 0],
      [92, 192, 0],
      [131, 168, 0],
      [150, 101, 0],
      [152, -33, 0],
    ]
    cord(edge, zipper, 5, 84)
    cord(
      nickel,
      zipper.map(([x, y, z]) => [x * 1.023, y * 1.018, z]),
      1.3,
      84,
    )
    function slider(x, y, z, angle) {
      box(nickel, x, y, z, 14, 11, 8, 3)
      add(new T.TorusGeometry(4, 1.6, 6, 18), steel, x, y - 3, z + 5)
      const a = sin(angle),
        b = cos(angle)
      add(new RoundedBoxGeometry(8, 26, 2, 1, 1), steel, x + a * 18, y - b * 18, z + 7, angle)
      add(new RoundedBoxGeometry(4, 12, 1, 1, 0.5), edge, x + a * 21, y - b * 21, z + 8.6, angle)
    }
    slider(86, -56, 81, 0.2)
    slider(-83, 166, 39, -0.15)
    // Stitched side tab and bartacks.
    box(0xab3421, 139, -134, 52, 21, 44, 4, 2)
    for (let i = 0; i < 3; i++) box(0xeedaae, 144, -124 - 9 * i, 55, 4, 3, 2)
    for (let s of [-1, 1]) for (let j = 0; j < 22; j++) box(0x545456, s * 119, -11 + j * 7, 52.6, 1.1, 4, 0.7)
  }
  for (const [color, geos] of batches) {
    const mesh = new T.Mesh(mergeGeometries(geos), material(color))
    mesh.castShadow = mesh.receiveShadow = detail
    group.add(mesh)
    for (const geo of geos) geo.dispose()
  }
  return group
}

export function mochilaModelo(detallada = true) {
  const i = detallada ? 1 : 0
  return (prototypes[i] ??= build(detallada)).clone()
}
