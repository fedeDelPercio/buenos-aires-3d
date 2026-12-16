import { T, PI, Batch, clamp } from './engine.js'
import { streetAudio } from './audio.js'
import { board, panel, surface, room, colors, X } from './comercioArte.js'

// Two original miniatures. The score, performers and curtains share a clock.
export const cartelera = ['Milonga de medianoche', 'Swing en Corrientes']
const parts = [
  {
    pace: 0.214,
    roots: [50, 43, 48, 45, 50, 46, 45, 50],
    melody: [
      69, 0, 74, 76, 77, 76, 74, 72, 70, 0, 69, 67, 70, 74, 0, 69, 67, 0, 72, 74, 76, 74, 72, 70, 69, 0, 64,
      0, 67, 69, 73, 76, 77, 0, 69, 74, 72, 69, 65, 69, 70, 0, 77, 74, 70, 0, 65, 62, 64, 0, 69, 73, 76, 0,
      79, 76, 77, 0, 76, 74, 74, 0, 0, 0,
    ],
  },
  {
    pace: 0.165,
    roots: [41, 46, 41, 43, 46, 43, 48, 41],
    melody: [
      69, 0, 72, 0, 75, 74, 0, 72, 70, 0, 67, 70, 74, 72, 0, 69, 65, 67, 0, 69, 72, 0, 69, 0, 67, 70, 0, 72,
      74, 0, 0, 69, 70, 0, 74, 0, 77, 79, 77, 74, 70, 0, 67, 69, 70, 72, 70, 67, 64, 0, 67, 69, 70, 0, 72, 74,
      77, 0, 72, 0, 69, 0, 65, 0,
    ],
  },
]
function music(t, id, play) {
  const { ctx, out, enabled } = streetAudio()
  if (!ctx || !enabled || t < 1.2) return
  const q = parts[id],
    i = Math.floor((t - 1.2) / q.pace)
  if (i === play.step) return
  play.step = i
  const note = (n, v, d, type = 'triangle', delay = 0) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      at = ctx.currentTime + delay
    o.type = type
    o.frequency.value = 440 * 2 ** ((n - 69) / 12)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(v, at + 0.012)
    g.gain.exponentialRampToValueAtTime(0.00001, at + d)
    o.connect(g).connect(out)
    o.start(at)
    o.stop(at + d + 0.02)
  }
  if (i >= 196) return
  if (i >= 192) {
    if (i === 192) for (const n of [0, 7, 12, 15 + id, 19]) note(q.roots[0] + n, 0.061, 1.54)
    return
  }
  const root = q.roots[(i >> 3) % 8],
    v = q.melody[i % 64],
    bar = i % 8
  if (v) {
    const p = v + (i >= 64 && i < 128 ? -12 : 0),
      d = q.pace * (q.melody[(i % 64) + 1] ? 1.79 : 3.25)
    note(p, 0.071, d, 'triangle', id && i % 2 ? 0.049 : 0)
    note(p + 12.04, 0.018, d * 0.9, 'sine', 0.015)
  }
  if (i % 2 === 0) note(root + (bar === 4 ? -5 : bar === 6 ? 2 : 0) - 12, 0.087, 0.28, 'sine')
  if (bar === 2 || bar === 6 || (!id && bar === 3)) {
    const minor = id ? root === 43 : root === 50
    for (let n of [minor ? 3 : 4, 7, 12]) note(root + n, 0.026, 0.23)
  }
}
function poster(id) {
  return surface(768, 1024, ({ c, rect, text, circle }) => {
    const color = id ? '#094862' : '#761f32'
    rect(0, 0, 768, 1024, color)
    for (let i = 0; i < 27; i++) {
      c.fillStyle = i % 2 ? '#ffe09314' : '#12080917'
      c.beginPath()
      c.moveTo(374, 461)
      c.lineTo(i * 29, 0)
      c.lineTo(i * 29 + 27, 0)
      c.fill()
    }
    circle(384, 474, 275, '#edb751')
    for (let i = 0; i < 19; i++) {
      const h = 65 + Math.sin(i * 44.7) * 52
      rect(i * 42, 798 - h, 43, h + 25, '#1b1116')
      for (let j = 0; j < 3; j++) rect(i * 42 + 6, 811 - h + j * 14, 13, 5, '#dd8b36')
    }
    const tower = (x, y) => {
      c.beginPath()
      c.moveTo(x - 12, y)
      c.lineTo(x - 7, y - 371)
      c.lineTo(x, y - 400)
      c.lineTo(x + 7, y - 371)
      c.lineTo(x + 12, y)
      c.fillStyle = '#291419'
      c.fill()
    }
    tower(571, 798)
    for (const [x, y, lean] of [
      [321, 353, 0.12],
      [406, 381, -0.31],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(lean)
      circle(0, 0, 43, '#271318')
      c.fillStyle = '#271318'
      c.beginPath()
      c.moveTo(-39, 43)
      c.lineTo(51, 36)
      c.lineTo(67, 195)
      c.lineTo(105, 404)
      c.lineTo(74, 404)
      c.lineTo(0, 233)
      c.lineTo(-134, 406)
      c.lineTo(-155, 406)
      c.lineTo(-52, 196)
      c.fill()
      c.rotate(0.43)
      rect(-143, 48, 308, 29, '#271318')
      c.restore()
    }
    text(id ? 'S W I N G' : 'M I L O N G A', 384, 110, 79, '#fff2cd', 900, 'Georgia')
    text(id ? 'EN CORRIENTES' : 'DE MEDIANOCHE', 384, 193, 56, '#fff2cd', 600, 'Georgia')
    text('DANZA   /   MÚSICA', 384, 859, 48, '#ffecbe')
    text('F U N C I Ó N   E N   V I V O', 384, 938, 33, '#ffcf7a')
    c.lineWidth = 8
    c.strokeStyle = '#ffcf7a'
    c.strokeRect(21, 21, 726, 982)
  })
}
export function lobby() {
  const r = room(),
    { sign, box, g, block, shell, actor } = r
  shell(8.72, 7.33, 4.13, 0x622428, 0x642126, 0x3a2622, true)
  for (let s of [-1, 1]) {
    for (let z of [0.35, 3.3, 6.6]) {
      g.cyl(s * 4.1, 0.08, z, 0.195, 3.98, 0xc19368, 16)
      for (let h of [0.05, 0.24, 3.52, 3.8]) g.cyl(s * 4.1, h, z, 0.245, 0.116, 0xf2bb68, 16)
    }
    for (let i = 0; i < 3; i++) {
      box(s * (3.91 + i * 0.1), 1.03, 3.34, 0.11, 2.07, 7.12, 0x5a251b, 3)
    }
    box(s * 2.95, 2.03, 6.89, 1.87, 3.07, 0.19, 0x976734, 3)
    box(s * 2.95, 2.03, 6.753, 1.72, 2.91, 0.16, 0x2e1d20)
    box(s * 2.95, 1.49, 6.64, 0.127, 0.54, 0.069, 0xd2a559)
  }
  r.posters = cartelera.map((_, i) =>
    [-1, 1].map((s) => sign(poster(i), s * 3.83, 2.08, 2.65, 1.93, 2.57, (-s * PI) / 2)),
  )
  box(0, 0.631, 4.7, 4.52, 1.15, 0.7, 0x72331e, 3)
  box(0, 1.239, 4.7, 4.77, 0.1, 0.87, 0xe5c688)
  for (let i = -7; i <= 7; i++) box(0.299 * i, 0.646, 4.333, 0.028, 1.05, 0.05, 0xdfa767)
  block(0, 5.9, 8.85, 3.14)
  for (let x of [-2.19, -0.84, 0.84, 2.19]) g.cyl(x, 1.23, 4.54, 0.047, 1.99, 0xcc8d38, 12)
  for (let i = -11; i < 12; i++)
    for (let y of [2.27, 3.32]) g.cyl(i * 0.217, y, 4.45, 0.048, 0.073, 0xffc576, 9, 1)
  sign(board('BOLETERÍA   ·   PLATEA  $6.000', '#271017', '#ffde9e', 50), 0, 2.79, 4.44, 4.82, 0.75)
  sign(board('ENTRADAS', '#211010', '#ffdb81', 68), 0, 0.663, 4.306, 2.7, 0.42)
  actor(7, -0.05, 5.42)
  actor(11, 1.71, 5.5, 0.48 + PI)
  r.end = 6.4
  r.width = 3.55
  return r.finish()
}
export function auditorium(id) {
  const r = room(true),
    { g, actor, sign, box, block, shell, mesh, root } = r
  const { light, gold, black } = colors
  const velvet = id ? 0x164566 : 0x8c1d30
  shell(17.8, 21.4, 8.85, 0x47271d, 0x501922, 0x181526, true)
  const exit = board('SALIDA', '#176551', '#ffffff', 71)
  for (let s of [-1, 1]) {
    box(s * 6.7, 1.74, 12.94, 2.11, 3.46, 0.23, 0x25141a)
    for (let x of [5.6, 7.8]) g.cyl(s * x, 0.07, 12.62, 0.13, 7.42, 0xc28848, 16)
    box(s * 6.7, 1.4, 12.81, 1.75, 2.75, 0.08, 0x462716, 3)
    sign(exit, s * 6.7, 3.43, 12.63, 1.42, 0.309)
    for (let i = 0; i < 10; i++) {
      const z = 0.49 + i * 1.235
      box(s * 8.65, 1.88, z, 0.26, 3.64, 1.22, velvet, 5)
      box(s * 8.476, 2.1, z, 0.085, 4.02, 0.07, gold)
      if (i % 2 === 0) {
        g.cyl(s * 8.27, 2.54, z + 0.38, 0.085, 0.324, 0xffd486, 16, 1, 0.157)
        g.cyl(s * 8.27, 2.38, z + 0.38, 0.03, 0.16, gold, 8)
      }
    }
    for (let level of [3.81, 6.13]) {
      for (let n = 0; n < 5; n++) {
        const z = 1.6 + 2.35 * n
        box(s * 7.83, level, z, 2.25, 0.19, 2.33, 0x57321b, 3)
        box(s * 6.72, level + 0.43, z, 0.19, 0.83, 2.35, velvet, 5)
        box(s * 6.64, level + 0.916, z, 0.25, 0.077, 2.36, gold)
        box(s * 6.64, level + 0.116, z, 0.21, 0.06, 2.37, 0xffbf68, 1)
        for (let j = -2; j <= 2; j++) g.cyl(s * 6.58, level + 0.23, z + j * 0.46, 0.022, 0.52, 0xf6b239)
        g.cyl(s * 6.77, level, z - 1.15, 0.102, 2.5, 0xac8348, 12)
        if (n % 2 === 0) actor(((n + 5 + (s + 1) * 2) % 15) + 1, s * 7.42, z, -PI * 0.29 * s, level, 1)
      }
    }
    for (let b of [-1, 1]) box(s * 4.18 + b * 2.77, 0.053, 6.2, 0.055, 0.008, 11.87, gold)
  }
  // A clear central aisle with two accessible front seats.
  r.seats = []
  for (let s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const z = 2.12 + j * 1.235
      block(s * 4.25, z, 5.25, 0.86)
      for (let k = 0; k < 8; k++) {
        const x = (2.004 + k * 0.636) * s
        box(x, 0.51, z - 0.241, 0.57, 0.92, 0.135, velvet)
        box(x, 0.99, z - 0.245, 0.504, 0.07, 0.156, velvet)
        box(x, 0.42, z + 0.038, 0.582, 0.15, 0.482, velvet)
        box(x, 0.226, z, 0.375, 0.409, 0.275, black)
        for (let n of [-1, 1]) box(x + 0.29 * n, 0.609, z, 0.061, 0.076, 0.42, 0x9c5c34, 3)
        if (k === 0 && j % 3 === 1) {
          r.seats.push({ x: X + x, z, j })
          box(x - 0.29 * s, 0.643, z - 0.142, 0.085, 0.048, 0.36, 0xffc55b, 1)
        } else if ((k * 5 + j + (s > 0 ? 8 : 3)) % 7 > 2) {
          const q = actor(1 + ((j * 5 + k * 13 + s + 15) % 15), x, z, 0, 0, 1)
          q.phase = j + k * 0.81 + s
        }
      }
    }
  }
  box(0, 0.523, 17.3, 12.15, 1.02, 8.05, 0x70482d, 3)
  box(0, 1.017, 17.26, 11.97, 0.107, 8.11, 0x654933, 6)
  box(0, 0.95, 13.235, 12.32, 0.078, 0.077, gold)
  box(0, 0.18, 13.212, 12.11, 0.079, 0.081, 0xffaf47, 1)
  for (let i = -12; i <= 12; i++) {
    box(i * 0.435, 1.14, 13.428, 0.146, 0.141, 0.115, 0xffdc89, 1)
    box(i * 0.435, 1.12, 13.39, 0.2, 0.063, 0.093, 0x181817)
  }
  box(0, 4.51, 20.9, 14, 7.72, 0.23, 0x18162c)
  for (let i = 0; i < 84; i++) {
    let x = ((i * 53) % 79) / 6.3 - 6.1,
      y = ((i * 31) % 61) / 11 + 1.62
    box(x, y, 20.733, 0.036, 0.042, 0.032, i % 4 === 0 ? 0xffc678 : 0xb2e4ff, 1)
  }
  for (let j = -10; j <= 10; j++) {
    const y = 1.34 + ((j * 19 + 99) % 5) * 0.29
    box(j * 0.564, y, 20.646, 0.51, (y - 1) * 2, 0.12, 0x1c1223)
    for (let k = 0; k < 5; k++)
      box(j * 0.564 + 0.063 * (k % 3), y + k * 0.117, 20.55, 0.049, 0.05, 0.03, 0xffbe5c, 1)
  }
  sign(board(cartelera[id].toUpperCase(), '#110f1b', '#ffdc9a', 51, 600, 'Georgia'), 0, 5.36, 20.57, 8, 0.956)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box(s * (5.62 + i * 0.252), 4.15, 13.49, 0.293, 6.66, 0.51, velvet, 5)
    }
    box(s * 5.47, 4.15, 13.09, 0.09, 6.86, 0.17, gold)
    for (let u of [1.28, 6.89]) g.cyl(s * 5.7, u, 13.37, 0.48, 0.14, gold, 16)
  }
  box(0, 7.51, 13.48, 12.98, 1.127, 0.36, velvet, 5)
  for (let j = 0; j < 4; j++) box(0, 6.99 + j * 0.38, 13.219, 12.88, 0.07, 0.19, gold)
  const curtains = []
  for (let s of [-1, 1]) {
    const b = new Batch()
    for (let j = 0; j < 48; j++) b.cyl(s * (j + 0.54) * 0.132, -0.04, 0, 0.09, 6.19, velvet, 10, 5)
    const curtain = mesh(b)
    curtain.position.set(0, 1.117, 13.85)
    curtains.push([curtain, s])
  }
  const beams = []
  for (let j = 0; j < 5; j++) {
    let c = id ? 0x3596fb : 0xea4e3b
    if (j % 2 === 0) c = 0xffcd72
    const geo = new T.CylinderGeometry(0.095, 1.41, 6.52, 15, 1, true)
    const beam = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.055,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
    beam.position.set((j - 2) * 1.84, 4.38, 15 + j * 0.55)
    root.add(beam)
    beams.push(beam)
    g.cyl((j - 2) * 1.84, 7.46, 15 + j * 0.55, 0.242, 0.41, black, 15)
    g.cyl((j - 2) * 1.84, 7.43, 15 + j * 0.55, 0.215, 0.043, c, 15, 1)
  }
  for (let i = 0; i < 3; i++) {
    const z = 2.2 + i * 4.25
    for (let j = 0; j < 24; j++) {
      const a = (j * PI) / 12
      g.cyl(0.88 * Math.cos(a), 7.2, z + 0.88 * Math.sin(a), 0.064, 0.212, light, 10, 1, 0.098)
    }
    g.cyl(0, 7.13, z, 0.964, 0.12, gold, 24)
    g.cyl(0, 7.25, z, 0.043, 1.6, gold)
  }
  // A pianist, 47 keys and a pair of travelling dancers per side.
  box(3.75, 1.71, 17.56, 2.19, 1.25, 0.61, black)
  box(3.75, 2.17, 17.9, 2.14, 0.08, 0.23, 0xf9edda, 1)
  for (let i = -23; i <= 23; i++)
    if (![1, 4].includes((i + 28) % 7)) box(3.75 + i * 0.044, 2.21, 17.96, 0.025, 0.089, 0.14, black)
  box(3.75, 1.298, 18.24, 1, 0.465, 0.46, black)
  const pianist = actor(14, 3.75, 18.255, PI, 1.02, 1)
  const pairs = [-1, 1].map((s, i) => [actor(i ? 2 : 14, 0, 15, PI, 1.02), actor(i ? 1 : 7, 0, 15, PI, 1.02)])
  const play = { step: -1 }
  r.animate = (time) => {
    const duration = parts[id].pace * 196 + 1.2
    const t = time % (duration + 5.35),
      b = t / parts[id].pace
    r.clock.value = t
    music(t, id, play)
    const open = clamp(t / 2.45) * clamp((duration + 4.91 - t) / 2.17)
    for (const [m, s] of curtains) m.position.x = s * 5.58 * (open * open * (3 - 2 * open))
    beams.forEach((m, j) => {
      m.rotation.z = 0.31 * Math.sin(t * 1.82 + j)
      m.material.opacity = 0.037 + 0.032 * open + 0.011 * Math.sin(b * 1.57)
    })
    pianist.left = [0.245 + 0.21 * Math.sin(8 * t), 1.506 + 0.034 * Math.sin(27 * t), 0.31]
    pianist.right = [-0.246 + 0.13 * Math.cos(11 * t), 1.49 + 0.036 * Math.cos(29 * t), 0.312]
    pairs.forEach(([lead, follow], j) => {
      const s = j ? 1 : -1,
        turn = b * 0.186 * s + 0.41 * Math.sin(0.75 * b),
        step = b * 1.57
      const wave = Math.sin(0.36 * b + s),
        L = 0.276 + (id ? 0.186 : 0.042) * (1 + wave)
      const center = s * 1.91 + wave * 0.89,
        Z = 15.75 + 0.37 * Math.cos(t * 1.45 + j * 4)
      for (const [i, o] of [lead, follow].entries()) {
        const dir = i ? 1 : -1
        o.x = X + center + dir * L * Math.sin(turn)
        o.z = Z + dir * L * Math.cos(turn)
        o.a = turn + PI * i
        o.phase = step + PI * i
        o.walk = t < duration ? 0.46 + 0.21 * Math.cos(0.58 * b) : 0
        o.left = [0.42, 1.38 + 0.176 * Math.sin(b * 0.32), 0.283]
        o.right = [-0.28, 1.183 + 0.073 * Math.cos(b * 0.39), 0.496]
        if (t >= duration) {
          o.a = PI
          o.left = [0.52, 1.66, 0.09]
          o.right = [-0.52, 1.66, 0.09]
        }
      }
    })
  }
  r.width = 8.03
  r.end = 12.826
  return r.finish()
}
