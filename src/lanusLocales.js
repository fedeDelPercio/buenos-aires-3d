import { batch, textures, canvasTex, rect, PI } from './engine.js'
import { baseLanus as centre } from './lanusPlano.js'

// [west, north, east, south], metres from the Lanús station datum.
export const lotesLocales = [
  [-94, -173, -41, -140],
  [-153, -116, -122, -91],
  [-151, -56, -121, -40],
]
const charcoal = 0x25242a
const brass = 0xb69857
const cream = 0xffe5a4
const black = 0x17181b
const lit = 4
const ink = 0xffffff
const panels = {}

function letreros() {
  // Independent atlas. Every label has a gutter, including transparent raised lettering.
  textures.lanussigns = canvasTex(2048, 2048, (c, sw, sh) => {
    function sign(name, x, y, w, h, paint) {
      panels[name] = rect((x + 3) / sw, 1 - (y + h - 3) / sh, (w - 6) / sw, (h - 6) / sh)
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      c.translate(w / 2, h / 2)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      paint(w, h)
      c.restore()
    }
    function text(label, size, fill, max, x = 0, y = 0, font = '900', family = 'Arial') {
      c.font = font + ' ' + size + 'px ' + family
      c.fillStyle = fill
      c.fillText(label, x, y, max)
    }
    function dot(x, y, r, color) {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, PI * 2)
      c.fill()
    }
    function background(color, w, h) {
      c.fillStyle = color
      c.fillRect(-w / 2, -h / 2, w, h)
    }

    sign('bingo', 0, 0, 1536, 350, (w, h) => {
      const grad = c.createLinearGradient(0, -135, 0, 122)
      grad.addColorStop(0, '#ffffe6')
      grad.addColorStop(0.38, '#fff5c2')
      grad.addColorStop(0.5, '#ebb15b')
      grad.addColorStop(0.96, '#ffe88b')
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 286,
          letter = 'BINGO'[i]
        text(letter, 342, '#732c1a', 280, x + 7, 23)
        text(letter, 342, grad, 280, x, 12)
      }
    })
    sign('code', 1536, 0, 512, 192, (w, h) => {
      text('codere', 124, '#b2d636', 492, 0, -1, 'bold')
    })
    sign('age', 1536, 192, 256, 256, (w, h) => {
      dot(0, 0, 121, '#f6f3ec')
      dot(0, 0, 112, '#b43432')
      dot(0, 0, 91, '#f6f3ec')
      text('+18', 99, '#1c1820', 167, 0, 4)
    })
    sign('door', 1792, 192, 256, 256, (w, h) => {
      background('#202027', w, h)
      text('INGRESO', 49, '#ffeac1', 229, 0, -42)
      text('4450', 57, '#fff7e6', 220, 0, 34)
    })
    sign('lanus', 0, 354, 1024, 159, () => {
      for (let i = 0; i < 5; i++) text('LANÚS'[i], 122, '#fffbe9', 170, (i - 2) * 184, 14)
    })
    sign('rock', 1024, 450, 1024, 178, (w, h) => {
      background('#191127', w, h)
      for (let i = 0; i < 64; i++) dot(((i * 59) % 1040) - 512, ((i * 29) % 198) - 95, 1 + (i % 4), '#864373')
      text('MÚSICA EN VIVO', 81, '#ffead1', 890, 0, -16)
      text('L A N Ú S    •    E S C E N A R I O', 28, '#e694ca', 758, 0, 44)
    })
    sign('pampas', 0, 517, 1018, 218, (w, h) => {
      background('#274337', w, h)
      c.strokeStyle = '#d3a357'
      c.lineWidth = 3
      c.strokeRect(-498, -98, 996, 196)
      c.strokeRect(-490, -90, 980, 180)
      text('Las Pampas', 143, '#fff2c8', 801, 0, 5, 'italic bold', 'Georgia, serif')
      for (const sx of [-1, 1]) {
        c.save()
        c.scale(sx, 1)
        c.fillStyle = '#f2cc86'
        c.fill(
          new Path2D(
            'M403 -4 Q443 -9 451 -53 Q465 -10 427 -1 Q480 -8 473 15 Q449 1 424 5 Q458 24 451 54 Q443 19 403 4 Z',
          ),
        )
        c.restore()
      }
    })
    sign('bar', 0, 738, 1018, 121, (w, h) => {
      text('CAFÉ   •   BAR   •   COCINA', 78, '#ffedbf', 952)
    })
    sign('menu', 1024, 632, 400, 608, (w, h) => {
      background('#242724', w, h)
      c.strokeStyle = '#d69552'
      c.lineWidth = 10
      c.strokeRect(-190, -294, 380, 588)
      c.strokeStyle = '#d5ccb1'
      c.lineWidth = 1
      c.strokeRect(-175, -276, 350, 552)
      text('Las Pampas', 55, '#ffca76', 310, 0, -217, 'italic bold', 'Georgia, serif')
      text('MENÚ DEL DÍA', 34, '#f2eee2', 311, 0, -144)
      for (const [i, dish] of [
        'Milanesa napolitana',
        'con papas fritas',
        'Ñoquis caseros',
        'Tortilla de papas',
        'Cortado y medialunas',
      ].entries())
        text(dish, 34, '#eee6d3', 310, 0, -75 + 56 * i, 'italic', 'Georgia, serif')
      text('•    BIENVENIDOS    •', 23, '#edbf79', 315, 0, 225)
    })
    sign('poster', 1430, 632, 618, 608, (w, h) => {
      const g = c.createRadialGradient(38, 37, 80, 5, 8, 401)
      g.addColorStop(0, '#943467')
      g.addColorStop(1, '#1b193b')
      background(g, w, h)
      for (let i = 0; i < 90; i++)
        dot(
          ((i * 137) % 605) - 300,
          ((i * 97) % 611) - 306,
          1 + (i % 7),
          i % 3 === 0 ? '#e3904d' : '#ffe0bd70',
        )
      text('BINGO', 150, '#ffe7af', 560, 0, -157)
      text('L A N Ú S', 55, '#fff3df', 460, 0, -48)
      for (const [i, col] of ['#9c5bcf', '#fd6743', '#37b494'].entries()) {
        c.save()
        c.translate((i - 1) * 144, 126 - 31 * (i % 2))
        c.rotate((i - 1) * 0.38)
        dot(0, 0, 93, col)
        dot(0, -6, 64, '#fff2d8')
        text(['7', '23', '81'][i], 84, '#27142d', 114, 0, 0)
        dot(-39, -63, 14, '#ffffffbe')
        c.restore()
      }
    })
    sign('coffee', 0, 866, 1018, 282, () => {
      text('McCafé', 229, '#fff2da', 921, 0, 9, 'italic bold', 'Georgia, serif')
    })
    sign('mc', 0, 1156, 1018, 217, () => {
      text('McDonald’s', 190, '#fffdf4', 986, 0, 8, 'bold')
    })
    sign('postres', 1024, 1248, 1024, 128, () => {
      text('CENTRO DE POSTRES', 83, '#fff8e6', 944)
    })
    sign('arch', 0, 1379, 612, 612, () => {
      c.fillStyle = '#ffca08'
      c.fill(
        new Path2D(
          'M-273 209 C-270 -213 -115 -374 0 -130 C113 -374 270 -213 273 209 L201 209 C194 -215 29 -319 29 178 L-29 178 C-29 -319 -194 -215 -201 209 Z',
        ),
      )
    })
    sign('club', 618, 1380, 682, 228, (w, h) => {
      background('#1e2325', w, h)
      text('codere', 124, '#b5d325', 586, 0, -30)
      text('C L U B', 41, '#ffffff', 443, 0, 63)
    })
    sign('mcdoor', 618, 1612, 682, 205, (w, h) => {
      background('#252320', w, h)
      text('H. YRIGOYEN   4475', 54, '#fff6dd', 635, 0, 0)
    })
    sign('placa', 618, 1820, 682, 217, (w, h) => {
      background('#201a22', w, h)
      text('AV. H. YRIGOYEN 4450', 49, '#f0dca9', 618, 0, 0)
    })
    sign('foil', 1305, 1380, 736, 650, (w, h) => {
      background('#2f2136', w, h)
      for (let i = -14; i < 15; i++) {
        c.save()
        c.translate(i * 64, 0)
        c.rotate(0.48)
        const g = c.createLinearGradient(-28, 0, 29, 0)
        g.addColorStop(0, '#201524')
        g.addColorStop(1, i % 3 ? '#79365b' : '#c58445')
        c.fillStyle = g
        c.fillRect(-28, -540, 57, 1080)
        c.restore()
      }
      for (let row = -13; row <= 13; row++) {
        for (let j = -16; j <= 16; j++) dot(j * 24, row * 26, 3.2, '#ffce9e70')
      }
    })
  })
}

function frontage(i, height, body) {
  const [west, north, east, south] = lotesLocales[i]
  const face = i === 0 ? -1 : 1
  const width = south - north
  const depth = east - west
  const x = face === 1 ? east : west
  const z = centre + (north + south) / 2
  const angle = (face * PI) / 2
  const g = batch('solid', x, z, 455)
  const fine = batch('detail', x, z, 150)
  const lights = batch('lanussigns', x, z, 380)
  const glass = batch('windows', x, z, 136)
  const point = (u, y, d) => [x + face * d, y, z - face * u]
  const box = (u, y, d, w, h, t, c, fx = 0) => g.box(...point(u, y, d), w, h, t, c, angle, fx)
  const trim = (u, y, d, w, h, t, c, fx = 0) => fine.box(...point(u, y, d), w, h, t, c, angle, fx)
  const column = (u, y, d, r, h, c, fx = 0, n = 12, top = r) =>
    fine.cyl(...point(u, y, d), r, h, c, n, fx, top)
  const sign = (name, u, y, d, w, h, fx = 1, turn = 0, tint = ink) =>
    lights.panel(...point(u, y, d), w, h, angle + turn, tint, fx, panels[name])
  const print = (name, u, y, d, w, h, uv) =>
    batch(name, x, z, 260).panel(...point(u, y, d), w, h, angle, ink, 0, uv)

  // Recessed shop windows: allow a clear depth between the glass and the interior.
  box(0, height / 2 - 0.04, -depth / 2 - 0.59, width, height + 0.08, depth - 1.18, body)
  box(0, 0.066, -0.565, width, 0.132, 1.27, 0x9e9c95)
  box(0, height - 0.12, -depth / 2, width + 0.18, 0.22, depth + 0.2, 0x66625e)
  box(0, height + 0.06, -depth / 2, width - 0.38, 0.14, depth - 0.38, 0x494545)
  for (const s of [-1, 1]) {
    box(s * (width / 2 - 0.14), height / 2, -0.58, 0.28, height, 1.22, body)
    box(s * (width / 2 - 0.15), height + 0.28, -depth / 2, 0.28, 0.48, depth, body)
    box(0, height + 0.28, -depth / 2 + s * (depth / 2 - 0.12), width, 0.48, 0.24, body)
    // Corrugated side walls, parapet and rainwater downpipes visible from the crossing.
    for (let j = 1; j < depth; j += 4)
      box(s * (width / 2 + 0.016), height * 0.5, -j, 0.07, height - 0.4, 0.14, 0x666467)
    for (const y of [0.42, height - 0.58])
      box(s * (width / 2 + 0.02), y, -depth / 2, 0.11, 0.16, depth - 0.02, 0x535559)
    for (let j = 0; j < 3; j++) {
      const u = s * (width * 0.23),
        d = -depth * (0.3 + j * 0.18)
      box(u, height + 0.59, d, 2.28, 0.87, 1.64, 0xa5a49d)
      trim(u, height + 0.65, d + 0.84, 2.1, 0.55, 0.052, 0x54555a)
      for (let k = -3; k <= 3; k++) trim(u, height + 0.62 + k * 0.08, d + 0.87, 2.12, 0.024, 0.065, 0x96999a)
      for (const k of [-0.53, 0.53]) column(u + k, height + 1.03, d, 0.38, 0.075, 0x41454a, 0, 16)
    }
  }
  const frames = (u, w, base, h, n, metal, door = false, d = 0) => {
    const step = w / n
    for (let i = 0; i < n; i++) {
      const a = u - w / 2 + step * (i + 0.5)
      glass.panel(...point(a, base + h / 2, d - 0.085), step - 0.045, h - 0.07, angle, 0x758e9b, 3)
      if (door) {
        trim(a, base + 0.83, 0.003, step, 0.075, 0.03, 0xb2b0a1)
        trim(a, base + 2.37, 0.008, step, 0.08, 0.115, metal)
        const handle = a + (i % 2 === 0 ? 1 : -1) * (step * 0.5 - 0.14)
        column(handle, base + 0.8, 0.058, 0.023, 0.87, 0xddd8ca, 0, 8)
        for (const k of [0.84, 1.62]) trim(handle, base + k, 0, 0.05, 0.043, 0.138, 0xbcbcc2)
      }
    }
    for (let i = 0; i <= n; i++) box(u - w / 2 + step * i, base + h / 2, d - 0.058, 0.075, h, 0.133, metal)
    for (const y of [base, base + h]) box(u, y, d - 0.06, w, 0.088, 0.15, metal)
  }
  function canopy(u, y, w, d, finish, edgeColor) {
    box(u, y, d * 0.5 - 0.38, w, 0.29, d + 0.76, finish)
    box(u, y + 0.14, d - 0.005, w + 0.09, 0.062, 0.11, edgeColor, lit)
    box(u, y - 0.145, d - 0.005, w + 0.06, 0.04, 0.08, edgeColor, lit)
    const count = Math.floor(w / 1.5)
    for (let j = 0; j < count; j++) {
      const a = u + w * ((j + 0.5) / count - 0.5)
      column(a, y - 0.164, d * 0.7, 0.105, 0.025, cream, lit, 10)
      trim(a, y - 0.151, d * 0.32, 0.034, 0.035, d * 1.3, 0x292623)
    }
    for (const s of [-1, 1]) trim(u + s * (w / 2 - 0.015), y, d / 2, 0.06, 0.34, d, finish)
  }
  return { width, box, trim, column, sign, print, frames, canopy }
}

function bingo() {
  const { width, box, trim, column, sign, print, frames, canopy } = frontage(0, 13.8, 0x4a4649)
  const wine = 0x50132d,
    gold = 0xffb347
  box(0, 9.35, -0.49, width - 0.18, 11.1, 1.21, 0x322632)
  box(0, 9.45, -1.13, 16, 13.9, 2.88, wine)
  box(0, 16.43, -1.08, 16.12, 0.24, 3.05, brass)
  // Central crown, stepped pilasters and vertical rows of marquee lights.
  for (const s of [-1, 1]) {
    box(s * 11.9, 8.76, 0.12, 7.71, 9.49, 0.44, 0x201c29)
    sign('foil', s * 11.9, 8.75, 0.36, 7.09, 8.81, 6)
    for (let i = 0; i < 3; i++) {
      const u = s * (7.59 + i * 0.55)
      const h = 12.9 - 0.76 * i
      box(u, 4 + h / 2, 0.34, 0.42, h, 0.64, 0x825844)
      box(u, 4 + h / 2, 0.679, 0.081, h - 0.25, 0.06, gold, lit)
    }
    box(s * 15.95, 7.61, 0.035, 0.96, 15.22, 0.48, charcoal)
    box(s * 15.95, 7.67, 0.31, 0.12, 14.94, 0.17, gold, lit)
    for (let k = 0; k < 4; k++) {
      const y = 4.63 + k * 0.25
      box(s * 12.14, y, 0.41, 6.39, 0.12, 0.2, k % 2 ? 0x8b2429 : gold, k % 2 ? 0 : lit)
    }
    for (let i = 0; i < 17; i++) trim(s * 7.08, 5.8 + i * 0.56, 0.38, 0.1, 0.11, 0.1, cream, lit)
    for (let j = 0; j < 2; j++) {
      const u = s * (8.53 + 5.42 * j)
      box(u, 1.976, -0.525, 5.28, 3.95, 1.11, 0x211c23)
      box(u, 2.02, 0.075, 3.07, 3.14, 0.14, brass)
      sign(j ? 'poster' : 'club', u, 2.02, 0.161, 2.94, j ? 3.01 : 1.06)
      if (!j) {
        box(u, 2.02, 0.152, 2.96, 3.02, 0.01, 0x1e2325)
        sign('age', u, 0.994, 0.165, 0.62, 0.62)
      }
      for (const t of [-1, 1]) {
        box(u + t * 2.26, 2.01, 0.028, 0.23, 3.94, 0.21, 0x615853)
        trim(u + t * 2.26, 2.41, 0.158, 0.064, 1.83, 0.08, cream, lit)
      }
    }
  }
  const w = 11.52
  print('vidrieras', 0, 1.98, -1.04, w, 3.82, rect(0.004, 0.252, 0.492, 0.245))
  frames(0, w, 0.13, 3.58, 8, 0x674535, true)
  sign('age', -4.89, 1.7, 0.015, 0.54, 0.54)
  sign('door', 4.98, 1.67, 0.015, 0.65, 0.65)
  canopy(0, 4.14, 32.9, 2.27, 0x241c26, 0xe39b49)
  box(0, 4.56, 1.8, 15.49, 0.71, 1.21, 0x211521)
  sign('placa', 0, 4.59, 2.421, 4.85, 0.64)
  for (let k = -34; k <= 34; k++) trim(k * 0.462, 4.14, 2.298, 0.061, 0.081, 0.059, cream, lit)
  sign('rock', 0, 6.09, 0.39, 12.88, 2.04)
  sign('lanus', 0, 8.63, 0.4, 9.93, 1.57)
  sign('bingo', 0, 11.09, 0.435, 14.06, 3.35, 1, 0, 0xfff1cd)
  sign('code', 0, 14.31, 0.384, 6.29, 2.31)
  for (const y of [7.3, 13.04, 15.78]) box(0, y, 0.39, 13.87, 0.054, 0.063, gold, lit)
  // Perpendicular blade sign, mounted high enough to keep the pavement unobstructed.
  box(-12.56, 9.54, 1.41, 0.43, 5.94, 2.31, 0x151e22)
  for (const s of [-1, 1]) {
    sign('poster', -12.56 + s * 0.228, 10.9, 1.41, 2.15, 2.43, 1, (s * PI) / 2)
    sign('code', -12.56 + s * 0.228, 8.91, 1.41, 2.09, 0.95, 1, (s * PI) / 2)
    sign('age', -12.56 + s * 0.228, 7.53, 1.41, 1.02, 1.02, 1, (s * PI) / 2)
    box(-12.56, 9.5 + s * 2.93, 1.41, 0.48, 0.071, 2.35, gold, lit)
  }
  box(-12.56, 9.54, 2.58, 0.205, 5.94, 0.069, gold, lit)
}

function mcdonalds() {
  const { width, box, trim, column, sign, print, frames, canopy } = frontage(1, 8.91, 0x837b72)
  const yellow = 0xffb807
  box(0, 6.3, -0.69, width, 6.14, 1.24, 0x373839)
  box(0, 7.22, -0.04, width, 3.39, 0.24, 0x3d3833)
  for (let j = 0; j < 25; j++) {
    const u = j - 12
    box(u, 7.31, 0.085, 0.97, 3.05, 0.073, j % 4 === 1 ? 0x6f5540 : 0x654c3a)
    for (let k = 0; k < 5; k++) trim(u + 0.192 * (k - 2), 7.3, 0.129, 0.023, 3.05, 0.025, 0x272524)
  }
  box(0, 9.22, -0.21, 25.21, 0.34, 1.06, black)
  box(0, 9.07, 0.37, 25.18, 0.093, 0.105, yellow, lit)
  box(0, 4.37, -0.031, 24.95, 1.66, 0.28, black)
  sign('mc', 0, 4.31, 0.13, 7.78, 1.42)
  sign('arch', -5.16, 4.31, 0.131, 1.72, 1.68)
  sign('postres', -9.53, 4.38, 0.13, 4.78, 0.61)
  sign('coffee', 9.16, 4.38, 0.13, 3.52, 1.13)
  // Window bays retain the actual aspect ratio of the existing restaurant interior.
  print('corner', 0, 1.78, -0.97, 11.94, 3.36, rect(0.052, 0.033, 0.895, 0.664))
  print('corner', -9.3, 1.78, -0.96, 5.78, 3.36, rect(0.053, 0.032, 0.336, 0.66))
  print('corner', 9.3, 1.78, -0.96, 5.8, 3.36, rect(0.609, 0.036, 0.34, 0.65))
  frames(0, 2.68, 0.12, 3.25, 2, charcoal, true)
  for (const s of [-1, 1]) {
    frames(s * 3.71, 4.68, 0.12, 3.25, 3, charcoal)
    frames(s * 9.26, 5.87, 0.12, 3.25, 4, charcoal)
    for (const u of [6.23, 12.29]) box(s * u, 1.78, -0.411, 0.41, 3.57, 1.14, charcoal)
    box(s * 9.1, 7.13, 0.175, 5.21, 2.91, 0.21, black)
    print(
      'corner',
      s * 9.1,
      7.16,
      0.29,
      4.97,
      2.64,
      s < 0 ? rect(0.211, 0.081, 0.17, 0.606) : rect(0.783, 0.081, 0.147, 0.606),
    )
    frames(s * 9.1, 4.98, 5.85, 2.62, 4, black, false, 0.418)

    for (let j = -3; j <= 3; j++) trim(s * 5.04 + j * 0.23, 7.18, 0.215, 0.1, 3.24, 0.15, 0xc28951)
  }
  box(0, 7.1, 0.189, 5.86, 3.93, 0.19, 0xa31c1b)
  sign('arch', 0, 7.12, 0.315, 4.39, 4.22)
  canopy(0, 3.508, 24.95, 1.91, 0x39383a, yellow)
  sign('mcdoor', 0, 2.91, 0.013, 2.24, 0.38)
  for (const s of [-1, 1]) {
    box(s * 9.29, 0.295, -0.88, 5.97, 0.47, 0.23, 0x815539)
    for (let j = 0; j < 3; j++) {
      const u = s * 9.29 + (j - 1) * 1.76
      column(u, 2.53, -0.46, 0.014, 0.85, 0x1f1713)
      column(u, 2.35, -0.46, 0.21, 0.2, 0x2e2322, 0, 12, 0.077)
      column(u, 2.336, -0.46, 0.185, 0.02, cream, lit)
    }
  }
}

function lasPampas() {
  const { width, box, trim, column, sign, print, frames, canopy } = frontage(2, 7.95, 0xb29878)
  const forest = 0x204439,
    almond = 0xe8dbc2,
    cedar = 0x633926
  box(0, 5.85, -0.535, width, 5.08, 1.17, 0xbba88a)
  for (const y of [5.07, 7.79, 8.19, 8.42]) box(0, y, 0.21, width + 0.09, 0.155, 0.53, almond)
  for (let j = 0; j < 5; j++) {
    const u = (j - 2) * 3.08
    box(u, 6.43, 0.088, 1.96, 2.31, 0.27, almond)
    box(u, 6.43, 0.233, 1.68, 2.04, 0.065, 0x765a3c)
    for (const side of [-1, 1]) {
      box(u + 0.385 * side, 6.46, 0.276, 0.71, 1.89, 0.033, 0x35403e, 3)
      box(u + side * 1.168, 6.44, 0.165, 0.53, 2.02, 0.186, forest)
      for (let k = -7; k <= 7; k++)
        trim(u + side * 1.168, 6.46 + k * 0.12, 0.261, 0.47, 0.056, 0.06, 0x466252)
    }
    box(u, 5.451, 0.22, 2.18, 0.126, 0.62, almond)
    box(u, 6.99, 0.321, 1.65, 0.068, 0.056, 0x664d36)
    box(u, 5.98, 0.61, 2.05, 0.051, 0.046, black)
    for (let k = -7; k <= 7; k++) trim(u + k * 0.139, 5.72, 0.61, 0.023, 0.52, 0.024, black)
  }
  print('vidrieras', -3.86, 1.69, -1.03, 7.31, 3.2, rect(0.502, 0.253, 0.36, 0.245))
  print('vidrieras', 3.86, 1.69, -1.03, 7.31, 3.2, rect(0.634, 0.253, 0.364, 0.245))
  print('vidrieras', 0, 1.69, -0.87, 2.15, 3.23, rect(0.566, 0.253, 0.094, 0.245))
  frames(0, 2.09, 0.117, 3.15, 2, cedar, true)
  for (const side of [-1, 1]) {
    frames(side * 4.16, 5.78, 0.13, 3.18, 4, cedar)
    for (const u of [1.17, 7.46]) {
      box(side * u, 1.72, -0.4, u > 2 ? 0.97 : 0.23, 3.51, 1.18, cedar)
      trim(side * u, 1.76, 0.211, 0.093, 2.75, 0.066, brass)
    }
    box(side * 4.1, 0.366, -0.041, 5.87, 0.63, 0.25, cedar)
    trim(side * 4.1, 0.698, 0.127, 5.9, 0.066, 0.16, brass)
    for (let k = -2; k <= 2; k++) {
      const u = side * 4.1 + k * 1.135
      trim(u, 0.379, 0.098, 0.98, 0.411, 0.077, 0x895039)
      trim(u, 0.375, 0.143, 0.858, 0.32, 0.031, 0x633322)
    }
    for (let k = 0; k < 3; k++) {
      const u = side * (2.12 + k * 1.91)
      column(u, 0.13, -0.571, 0.047, 0.7, brass)
      column(u, 0.799, -0.571, 0.376, 0.051, cedar, 0, 16)
      column(u, 2.73, -0.51, 0.012, 0.6, brass)
      column(u, 2.47, -0.51, 0.201, 0.262, cream, lit, 16, 0.093)
      column(u, 2.438, -0.51, 0.216, 0.041, brass, 0, 16)
    }
    box(side * 6.27, 1.64, 0.034, 1.11, 1.66, 0.132, 0x332019)
    sign('menu', side * 6.27, 1.64, 0.112, 1.059, 1.588, 6)
    box(side * 7.46, 2.28, 0.34, 0.25, 0.54, 0.26, cream, lit)
    for (const y of [1.99, 2.56]) box(side * 7.46, y, 0.343, 0.33, 0.081, 0.34, black)
  }
  canopy(0, 3.46, 15.95, 1.41, forest, brass)
  box(0, 4.24, 0.16, width, 1.32, 0.48, forest)
  sign('pampas', 0, 4.25, 0.423, 6.33, 1.27)
  for (const side of [-1, 1]) sign('bar', side * 5.47, 4.23, 0.424, 4.09, 0.51, 6)
  for (let i = -23; i <= 23; i++) {
    box(i * 0.334, 3.207, 1.363, 0.334, 0.26, 0.09, i % 2 ? forest : 0xddcead)
    column(i * 0.334, 3.052, 1.372, 0.042, 0.063, cream, lit)
  }
}

export function construirLocales() {
  letreros()
  bingo()
  mcdonalds()
  lasPampas()
}
