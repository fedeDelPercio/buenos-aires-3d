import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const graphite = 0x303337,
  charcoal = 0x181b1c,
  pewter = 0x798187,
  silver = 0xd6dce0
const olive = 0x72764b,
  moss = 0x505639,
  gold = 0xdcb454
const profile = (points, n) =>
  new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )

// Both views use the same silhouette. The world renderer bakes a lighter
// version into its vertex-colour mesh and skips the close-up textures.
export function drawProp(kind, add, near = false) {
  const n = near ? 32 : 12
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, near ? 2 : 1, r)
  if (kind === 'blade') {
    add(
      profile(
        [
          [0, -72],
          [14, -72],
          [17, -69],
          [17, -63],
          [15, -60],
          [14, -43],
          [15, 33],
          [17, 44],
          [17, 49],
          [15, 51],
          [0, 51],
        ],
        n,
      ).scale(1.18, 1, 0.9),
      graphite,
    )
    if (near)
      for (let y = -54; y < 42; y += 12)
        add(
          profile(
            [
              [14.5, -2],
              [15.5, -1],
              [15.5, 1],
              [14.5, 2],
            ],
            n,
          ).scale(1.18, 1, 0.9),
          charcoal,
          0,
          y,
        )
    add(box(74, 11, 33, 4), charcoal, 1, 56)
    add(box(66, 3.5, 30, 1.5), pewter, 1, 61)
    add(box(47, 12, 21, 4), graphite, 0, 65)
    // Asymmetric facets catch the light independently as the camera turns.
    const rows = [
      [68, -20, 20, 4],
      [87, -20, 20, 4],
      [93, -21.5, 20, 4],
      [155, -21.5, 20, 4],
      [195, -21, 20, 3.7],
      [211, -19, 17, 3],
      [226, -15, 12, 2.4],
      [242, -8, 8, 1.7],
      [261, 5, 5.1, 0.05],
    ]
    const sections = [
      [0, 0],
      [0.06, 0.52],
      [0.49, 1],
      [0.93, 1],
      [1, 0.58],
    ]
    const hues = [silver, 0xb3c0cb, 0x697887, 0xa5b0bb, 0x586371]
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const xyz = [],
          uv = [],
          indices = []
        for (const [y, left, right, r] of rows) {
          const i = xyz.length / 3
          for (let j = k; j <= k + 1; j++) {
            const [u, depth] = sections[j] || [1, 0]
            xyz.push(left + (right - left) * u, y, r * depth * side)
            uv.push(u, (y - 68) / 193)
          }
          if (i) indices.push(i - 2, i - 1, i, i, i - 1, i + 1)
        }
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
        g.setIndex(side > 0 ? indices : indices.reverse())
        g.computeVertexNormals()
        add(g, hues[k], 0, 0, 0, 'steel')
      }
    }
    return
  }

  add(
    profile(
      [
        [0, -45],
        [16, -44],
        [26, -39],
        [33, -32],
        [38, -22],
        [41, -8],
        [41, 8],
        [39, 18],
        [35, 27],
        [27, 35],
        [17, 39],
        [0, 40],
      ],
      n,
    ).rotateY(Math.PI),
    olive,
    0,
    0,
    0,
    'paint',
  )
  add(
    profile(
      [
        [37, -25],
        [39, -23],
        [39, -21],
        [38, -19],
      ],
      n,
    ),
    moss,
  )
  add(
    profile(
      [
        [34, 26],
        [35, 28],
        [31, 32],
        [28, 33],
      ],
      n,
    ),
    gold,
  )
  add(
    profile(
      [
        [0, 37],
        [21, 37],
        [21, 40],
        [17, 43],
        [15, 49],
        [0, 50],
      ],
      n,
    ),
    moss,
  )
  add(box(33, 17, 25, 4), graphite, 0, 52)
  add(box(44, 6, 20, 2), pewter, 5, 61)
  add(box(6, 38, 20, 2).rotateZ(0.59), pewter, 34, 47)
  add(box(6, 51, 20, 2).rotateZ(-0.06), pewter, 43, 7)
  add(new T.TorusGeometry(14.5, 1.85, near ? 8 : 4, n).rotateY(0.22), 0xb8b7a5, -24, 52, 17)
  if (near) {
    add(new T.CylinderGeometry(4, 4, 28, 16).rotateX(Math.PI / 2), silver, -10, 53)
    add(new T.CylinderGeometry(2, 2, 29, 16).rotateX(Math.PI / 2), charcoal, -10, 53)
  }
}

const finishes = new Map()
function finish(style) {
  if (finishes.has(style)) return finishes.get(style)
  const canvas = document.createElement('canvas')
  const w = (canvas.width = style === 'grip' ? 128 : 512),
    h = (canvas.height = w)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ddd'
  ctx.fillRect(0, 0, w, h)
  if (style === 'steel') {
    const sky = ctx.createLinearGradient(0, h, w * 0.45, 0)
    for (const [t, c] of [
      [0, '#7c858a'],
      [0.2, '#fff'],
      [0.42, '#a7b2bb'],
      [0.78, '#f0f4ff'],
      [1, '#a2a1a0'],
    ])
      sky.addColorStop(t, c)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
  }
  if (style === 'paint') {
    ctx.textAlign = 'center'
    ctx.fillStyle = '#484833'
    ctx.font = '900 36px sans-serif'
    ctx.fillText('B A', 256, 255)
    ctx.font = 'bold 23px monospace'
    ctx.fillText('SUR · 36', 256, 289)
    for (let x = 32; x < w; x += 64) {
      if (x === 224 || x === 288) continue
      ctx.fillStyle = '#838383'
      ctx.fillRect(x, 128, 3, 241)
      ctx.fillStyle = '#fff'
      ctx.fillRect(x + 3, 128, 2, 241)
    }
  }
  // Local, repeatable patina. Never advance the city's procedural seed.
  let seed = 1936
  const noise = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = noise() < 0.5 ? '#ffffff35' : '#00000024'
    ctx.fillRect(noise() * w, noise() * h, noise() * (style === 'steel' ? 150 : 6), 1)
  }
  const grain = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < grain.data.length; i += 4) {
    const d = (noise() - 0.5) * (style === 'steel' ? 20 : 60)
    for (let j = i; j < i + 3; j++) grain.data[j] += d
  }
  ctx.putImageData(grain, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  const material = new T.MeshPhongMaterial({
    vertexColors: true,
    map,
    specular: style === 'steel' ? 0x34363a : 0x303032,
    shininess: style === 'steel' ? 28 : 18,
  })
  finishes.set(style, material)
  return material
}

export function handProp(kind) {
  const root = new T.Group()
  const batches = new Map()
  drawProp(
    kind,
    (g, hex, x = 0, y = 0, z = 0, style = 'grip') => {
      const geo = g.index ? g.toNonIndexed() : g
      geo.translate(x, y, z).scale(0.001, 0.001, 0.001)
      const c = new T.Color(hex)
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      if (!batches.has(style)) batches.set(style, [])
      batches.get(style).push(geo)
    },
    true,
  )
  for (const [style, geos] of batches) root.add(new T.Mesh(mergeGeometries(geos), finish(style)))
  return root
}
