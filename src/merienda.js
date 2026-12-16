import { T, canvasTex } from './engine.js'
const PI = Math.PI
export function merienda(kind) {
  const root = new T.Group(),
    choc = kind === 'chocolate',
    soda = kind === 'soda'
  const paint = (draw, w = 512, h = 256) => {
    const t = canvasTex(w, h, draw)
    t.colorSpace = T.SRGBColorSpace
    return t
  }
  function part(geo, c, y = 0, map = null, parent = root) {
    const m = new T.Mesh(
      geo,
      new T.MeshPhongMaterial({
        color: c,
        map,
        side: T.DoubleSide,
        shininess: soda ? 60 : 12,
        specular: soda ? 0x656570 : 0x22180f,
      }),
    )
    m.position.y = y
    parent.add(m)
    return m
  }
  if (soda) {
    const label = paint((c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0)
      g.addColorStop(0, '#900417')
      g.addColorStop(0.44, '#eb1025')
      g.addColorStop(1, '#920011')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff7df'
      c.beginPath()
      c.moveTo(0, 180)
      c.bezierCurveTo(130, 76, 242, 273, 512, 132)
      c.lineTo(512, 156)
      c.bezierCurveTo(236, 283, 110, 116, 0, 191)
      c.fill()
      c.textAlign = 'center'
      c.font = 'italic 900 53px Georgia'
      c.fillText('Porteña', 256, 118)
      c.font = 'bold 15px Arial'
      c.fillText('COLA   •   ORIGINAL', 256, 146)
      c.font = '12px Arial'
      c.fillText('354 ml', 256, 231)
      c.fillStyle = '#190a0a'
      c.fillRect(60, 27, 40, 111)
      for (let i = 0; i < 32; i++) c.fillRect(378 + 2 * i, 39, 1 + (i % 2), 46)
      for (let i = 0; i < 280; i++) {
        c.fillStyle = '#ffffff5c'
        c.beginPath()
        c.arc(Math.random() * w, Math.random() * h, Math.random() * 1.3, 0, 2 * PI)
        c.fill()
      }
    })
    const rings = [
      [0.027, -0.061],
      [0.032, -0.056],
      [0.033, -0.05],
      [0.033, 0.045],
      [0.032, 0.05],
      [0.027, 0.058],
      [0.027, 0.061],
    ]
    part(
      new T.LatheGeometry(
        rings.map(([x, y]) => new T.Vector2(x, y)),
        48,
        -PI,
      ),
      0xffffff,
      0,
      label,
    )
    for (const s of [-1, 1]) {
      part(new T.CylinderGeometry(0.027, 0.027, 0.0025, 42), 0xb7c0c7, s * 0.061)
      part(new T.TorusGeometry(0.026, 0.0014, 8, 42), 0xe1e3e4, s * 0.062).rotation.x = PI / 2
    }
    const tab = part(new T.TorusGeometry(0.007, 0.002, 8, 24), 0xd9dfe1, 0.064)
    tab.scale.y = 1.45
    tab.rotation.x = PI / 2
    tab.position.z = -0.006
    const opening = part(new T.CylinderGeometry(0.009, 0.009, 0.001, 22), 0x1a120d, 0.0624)
    opening.scale.z = 0.83
    opening.position.z = 0.013
    root.userData.consumo = () => {}
    return root
  }
  const stack = new T.Group()
  root.add(stack)
  const r = choc ? 0.033 : 0.055
  const noise = paint((c, w, h) => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * w,
        y = Math.random() * h
      c.fillStyle = 'rgba(72,31,2,' + Math.random() * 0.29 + ')'
      c.fillRect(x, y, Math.random() * 4, Math.random() * 4)
    }
  })
  const layer = (height, rad, y, col, amount, round = 1) => {
    const profile = Array.from({ length: 13 }, (_, i) => {
      const a = (PI * i) / 12
      return new T.Vector2(
        rad * Math.pow(Math.sin(a), round),
        height * Math.sign(-Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.69),
      )
    })
    const geo = new T.LatheGeometry(profile, 64)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        a = Math.atan2(z, x)
      const f = 1 + amount * (Math.sin(11 * a) + 0.25 * Math.sin(37 * a + 0.6) + 0.44 * Math.cos(24 * a))
      pos.setXYZ(i, x * f, pos.getY(i) + rad * amount * 0.6 * Math.sin(309 * x) * Math.cos(386 * z), z * f)
    }
    geo.computeVertexNormals()
    return part(geo, col, y, noise, stack)
  }
  if (choc) {
    layer(0.013, r, 0.011, 0x491e0e, 0.02, 0.23)
    layer(0.008, r * 0.992, 0, 0x68290d, 0.04, 0.19)
    layer(0.012, r, -0.011, 0x512008, 0.019, 0.25)
    for (let j = -2; j < 3; j++) {
      const pts = []
      for (let i = -12; i <= 12; i++) {
        const x = j * 0.009 + 0.002 * Math.cos(i * 0.74),
          z = i * 0.0016
        pts.push(new T.Vector3(x, 0.024 - 0.005 * ((x * x + z * z) / 0.001), z))
      }
      part(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, 0.00094, 6, false), 0x773918, 0, null, stack)
    }
  } else {
    layer(0.016, 0.054, -0.032, 0xe3a058, 0.016, 0.36)
    layer(0.009, 0.055, -0.015, 0x53200a, 0.041, 0.24)
    layer(0.006, 0.054, -0.005, 0xffaf12, 0.075, 0.15)
    layer(0.006, 0.052, 0, 0x812812, 0.044, 0.19)
    layer(0.006, 0.05, 0.008, 0xdc2210, 0.032, 0.29)
    layer(0.004, 0.056, 0.015, 0x8cac24, 0.097, 0.36)
    layer(0.026, r, 0.033, 0xe88d2f, 0.012, 0.81)
    for (let i = 0; i < 50; i++) {
      const a = i * 2.4,
        d = r * 0.88 * Math.sqrt(i / 50)
      const seed = part(
        new T.SphereGeometry(0.00115, 6, 4),
        0xffe897,
        0.033 + 0.026 * Math.pow(1 - (d / r) ** 2.45, 0.34),
        null,
        stack,
      )
      seed.scale.set(1.7, 0.56, 0.81)
      seed.rotation.y = i * 13
      seed.position.x = d * Math.cos(a)
      seed.position.z = d * Math.sin(a)
    }
  }
  const wrap = paint((c, w, h) => {
    c.fillStyle = choc ? '#122e63' : '#fff4d0'
    c.fillRect(0, 0, w, h)
    c.fillStyle = choc ? '#f4c46a' : '#da1719'
    c.fillRect(0, 16, w, 7)
    c.fillRect(0, h - 26, w, 8)
    c.textAlign = 'center'
    c.font = choc ? 'italic bold 89px Georgia' : 'bold 77px Arial'
    c.fillText(choc ? 'Del Plata' : 'McDonald’s', w / 2, 149)
    c.font = 'bold 25px Arial'
    c.fillText(choc ? 'ALFAJOR DE CHOCOLATE' : 'BUENOS AIRES', w / 2, 195)
  })
  const paper = new T.CylinderGeometry(r * 1.08, r * 0.97, choc ? 0.041 : 0.055, 54, 6, true, -PI)
  const pos = paper.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const f = 1 + 0.012 * Math.sin(i * 21) + 0.012 * Math.cos(i * 4.8)
    pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) + 0.002 * Math.sin(18 * i), pos.getZ(i) * f)
  }
  const holder = part(paper, 0xffffff, choc ? -0.007 : -0.025, wrap)
  stack.rotation.x = choc ? 0.72 : 0.19
  stack.position.y = choc ? 0.014 : 0
  root.userData.consumo = (k) => {
    stack.scale.set(1 - 0.59 * k, 1 - 0.76 * k, 1 - 0.62 * k)
    holder.scale.y = 1 - 0.46 * k
  }
  return root
}
