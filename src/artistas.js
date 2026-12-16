import { PI, TAU, clamp } from './engine.js'
import {
  model,
  group,
  sign,
  ball,
  rod,
  link,
  shadow,
  steel,
  ink,
  red,
  amber,
  white,
  lens,
} from './utileria.js'
import { wheel } from './rodados.js'
export function paseo(parent) {
  const dogs = [0xa55b2a, 0x2e2622, 0xe9b15a, 0xd4d2bb, 0x764633].map((c, i) => {
    const root = group(parent),
      body = group(root),
      head = group(body, 0, 0.472, 0.31),
      tail = group(body, 0, 0.401, -0.28)
    const size = [0.86, 1.26, 1.09, 0.71, 0.94][i],
      collar = [red, 0x278ab1, 0x818829, amber, 0xe45026][i]
    root.scale.setScalar(size)
    const line = link(parent, 0.008, collar)
    const legs = []
    model(body, (b) => {
      ball(b, 0, 0.372, 0, 0.133, 0.158, 0.343, c)
      ball(b, 0, 0.34, 0.167, 0.134, 0.156, 0.164, i % 2 ? c : white)
      ball(b, 0, 0.375, -0.196, 0.146, 0.162, 0.175, c)
      rod(b, [0, 0.317, 0.198], [0, 0.575, 0.311], 0.147, c, 0.095)
      rod(b, [0, 0.477, 0.26], [0, 0.52, 0.281], 0.123, collar, 0.12)
      ball(b, 0, 0.463, 0.38, 0.029, 0.031, 0.013, amber)
      if (i === 3 || i === 0) ball(b, 0.041, 0.465, -0.169, 0.094, 0.088, 0.112, 0x663921)
    })
    model(head, (b) => {
      ball(b, 0, 0.122, 0.025, 0.126, 0.133, 0.144, c)
      ball(b, 0, 0.071, 0.162, 0.082, 0.066, 0.112, i % 2 === 0 ? 0xd6b68c : c)
      ball(b, 0, 0.09, 0.247, 0.045, 0.033, 0.025, ink)
      ball(b, 0, 0.025, 0.186, 0.064, 0.018, 0.063, ink)
      ball(b, 0, -0.013, 0.215, 0.034, 0.052, 0.013, 0xd27375)
      for (const s of [-1, 1]) {
        ball(b, s * 0.064, 0.157, 0.144, 0.019, 0.019, 0.014, ink)
        ball(b, s * 0.064, 0.162, 0.156, 0.005, 0.005, 0.005, white)
        if (i % 2) rod(b, [s * 0.079, 0.191, -0.026], [s * 0.112, 0.34, -0.03], 0.068, c, 0.008)
        else ball(b, s * 0.117, 0.111, -0.004, 0.045, 0.126, 0.071, 0x582e16)
      }
    })
    model(tail, (b) => {
      rod(b, [0, 0, 0], [0, 0.092, -0.179], 0.039, c, 0.03)
      rod(b, [0, 0.092, -0.179], [0, 0.235, -0.247], 0.03, c, 0.018)
      rod(b, [0, 0.235, -0.247], [0, 0.298, -0.242], 0.018, white, 0.009)
    })
    for (let side of [-1, 1])
      for (let end of [-1, 1]) {
        const q = group(body, side * 0.086, 0.354, end * 0.193)
        model(q, (b) => {
          rod(b, [0, 0, 0], [0, -0.162, -0.041 * end], 0.068, c, 0.034)
          rod(b, [0, -0.162, -0.041 * end], [0, -0.312, 0], 0.035, c, 0.026)
          ball(b, 0, -0.315, 0.024, 0.044, 0.037, 0.068, white)
        })
        legs.push([q, side * end])
      }
    shadow(root, 0.61, 1.26)
    return (t, step) => {
      const x = (i - 2) * 0.56 + 0.074 * Math.sin(1.6 * t + i),
        z = 1.1 + 0.38 * (i % 2) + 0.23 * Math.sin(t + i)
      root.position.set(x, 0, z)
      root.rotation.y = 0.12 * x + 0.083 * Math.cos(t * 1.6 + i)
      head.rotation.y = 0.26 * Math.sin(t * 1.72 + i)
      head.rotation.x = 0.17 + 0.19 * Math.sin(1.4 * t + i)
      tail.rotation.y = 0.49 * Math.sin(9 * t + i)
      const a = (t * 10.5) / size + i
      body.position.y = step * 0.013 * Math.sin(2 * a)
      for (const [q, s] of legs) q.rotation.x = step * s * 0.49 * Math.sin(a)
      line(
        [i > 1 ? 0.239 : -0.239, 1.03, 0.354],
        [x + 0.27 * size * Math.sin(root.rotation.y), 0.536 * size, z + 0.249 * size],
      )
    }
  })
  return (t, m) => dogs.forEach((d) => d(t, m))
}
export function guitar(a) {
  const instrument = group(a.node, 0, 0.987, 0.253)
  instrument.rotation.z = 0.319
  model(instrument, (b) => {
    const wood = 0x803910
    for (const [x, h] of [
      [-0.167, 0.194],
      [0.106, 0.149],
    ]) {
      ball(b, x, 0, 0, h * 1.115, h, 0.079, wood)
      ball(b, x, 0, 0.047, h * 1.09, h * 0.973, 0.047, 0xd78a3c)
    }
    rod(b, [-0.028, 0, 0.084], [-0.028, 0, 0.097], 0.089, 0xf0cb89, 0.089, 24)
    rod(b, [-0.028, 0, 0.097], [-0.028, 0, 0.099], 0.073, 0x271912, 0.073, 24)
    b.box(0.342, 0, 0.069, 0.519, 0.066, 0.054, 0x3e281c)
    b.box(0.63, 0, 0.074, 0.119, 0.085, 0.053, wood)
    b.box(-0.214, 0, 0.095, 0.037, 0.176, 0.019, 0x4d2c16)
    for (let i = 0; i < 16; i++) b.box(0.111 + i * 0.026, 0, 0.098, 0.004, 0.068, 0.006, steel)
    for (let i = 0; i < 6; i++) b.box(0.201, 0.008 * i - 0.02, 0.109, 0.862, 0.0025, 0.004, white)
    for (let i = 0; i < 3; i++) b.box(0.59 + i * 0.038, 0, 0.061, 0.014, 0.122, 0.019, steel)
    rod(b, [-0.266, 0.063, -0.041], [0.031, 0.413, -0.218], 0.019, 0x452713)
  })
  a.left = [0.409, 1.127, 0.344]
  const box = group(a.node, -0.136, 0.02, 0.991, -0.33)
  model(box, (b) => {
    b.box(0, 0.07, 0, 0.916, 0.14, 0.34, 0x3c332e)
    b.box(0, 0.141, 0, 0.858, 0.011, 0.29, 0x661927)
    for (let i = 0; i < 9; i++)
      b.cyl(0.36 * Math.cos(i * 34), 0.153, 0.094 * Math.sin(i * 4), 0.023, 0.006, amber)
    b.box(0.309, 0.16, 0, 0.154, 0.007, 0.083, 0x72918a, 0.38)
    b.box(0, 0.275, -0.163, 0.93, 0.297, 0.049, 0x312923)
  })
  sign(box, 11, 0, 0.281, -0.135, 0.54, 0.151)
  return (t) => {
    a.right = [-0.126 + 0.029 * Math.sin(t * 16), 0.971 + 0.116 * Math.sin(t * 15.95), 0.398]
    a.left[0] = 0.365 + 0.093 * Math.cos(Math.floor(t / 1.57) * 3)
    instrument.rotation.z = 0.319 + 0.019 * Math.cos(t * 4)
  }
}
export function trick(a) {
  const colors = [0xf9bf32, 0xf45930, 0x3ee5cf],
    teal = 0x066b6c
  model(a.node, (b) => {
    ball(b, 0, 1.618, 0.006, 0.132, 0.171, 0.142, teal)
    ball(b, 0, 1.635, 0.068, 0.141, 0.057, 0.109, ink)
    ball(b, 0, 1.645, 0.081, 0.136, 0.042, 0.103, amber)
    for (const x of [-0.11, 0, 0.11]) ball(b, x, 1.757, 0.009, 0.034, 0.093, 0.034, amber)
    for (let s of [-1, 1]) {
      ball(b, s * 0.196, 1.37, 0, 0.104, 0.099, 0.122, teal)
      rod(b, [s * 0.182, 1.366, 0.112], [0, 1.173, 0.166], 0.028, amber)
    }
    b.cyl(0, 0.896, 0, 0.191, 0.075, teal)
    b.face(
      [
        [-0.191, 1.388, -0.121],
        [0.191, 1.388, -0.121],
        [0.292, 0.645, -0.287],
        [-0.292, 0.645, -0.287],
      ],
      teal,
    )
    b.face(
      [
        [-0.292, 0.645, -0.288],
        [0.292, 0.645, -0.288],
        [0.284, 0.715, -0.279],
        [-0.284, 0.715, -0.279],
      ],
      amber,
    )
  })
  const balls = colors.map((c) =>
    model(a.node, (b) => {
      ball(b, 0, 0, 0, 0.058, 0.058, 0.058, c, 1)
      ball(b, -0.013, 0.025, 0.043, 0.015, 0.014, 0.013, white, 1)
    }),
  )
  return (t) => {
    const beat = t / 0.366
    balls.forEach((m, i) => {
      const k = beat + i,
        side = Math.floor(k / 3) % 2 ? -1 : 1,
        u = (k % 3) / 3
      m.position.set(
        side * (0.26 - 0.52 * u),
        1.152 + 4 * 0.97 * u * (1 - u),
        0.468 + 0.034 * Math.sin(u * TAU),
      )
    })
    a.left = [0.253, 1.083 + 0.069 * Math.cos(beat * PI), 0.441]
    a.right = [-0.253, 1.083 - 0.069 * Math.cos(beat * PI), 0.441]
  }
}
export function coffee(s) {
  const q = group(s.root, 0, 0, -0.61)
  shadow(q, 1.73, 1.1)
  model(q, (b) => {
    b.box(0, 0.561, 0, 1.035, 0.652, 0.514, 0x76391c)
    b.box(0, 0.897, 0, 1.12, 0.051, 0.576, steel)
    b.box(0, 0.37, 0, 1.071, 0.027, 0.544, steel)
    for (let x of [-0.457, 0.457]) for (let z of [-0.217, 0.217]) b.cyl(x, 0.315, z, 0.018, 0.582, steel)
    for (let i = 0; i < 4; i++) {
      const x = -0.381 + i * 0.171
      b.cyl(x, 0.915, 0.068, 0.078, 0.341, i % 2 ? steel : red, 16)
      b.cyl(x, 1.256, 0.068, 0.077, 0.062, ink, 16, 0.0, 0.048)
      b.box(x, 1.32, 0.062, 0.037, 0.029, 0.148, ink)
      b.cyl(x, 0.985, 0.068, 0.079, 0.036, white, 16)
    }
    for (let k = 0; k < 15; k++) b.cyl(0.211, 0.928 + 0.012 * k, 0.136, 0.032, 0.05, white, 12, 0, 0.043)
    b.box(0.316, 0.949, -0.086, 0.39, 0.04, 0.258, 0x583320)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        ball(b, 0.21 + 0.113 * i, 0.994, -0.171 + j * 0.079, 0.056, 0.026, 0.033, 0xcb7022)
      }
    for (let x of [0.128, 0.504]) for (let z of [-0.216, 0.043]) b.cyl(x, 0.954, z, 0.007, 0.173, steel)
    b.box(0.315, 1.133, -0.08, 0.403, 0.016, 0.284, steel)
    rod(b, [-0.48, 0.45, 0.152], [-0.48, 2.092, 0.152], 0.021, steel)
    for (let i = 0; i < 16; i++) {
      const point = (j, r, h) => [r * Math.cos((j * PI) / 8), h, r * Math.sin((j * PI) / 8)]
      b.face([point(i, 1.12, 2.06), point(i + 1, 1.12, 2.06), [0, 2.42, 0]], i % 2 ? red : white)
      b.face(
        [point(i, 1.12, 2.06), point(i + 1, 1.12, 2.06), point(i + 1, 1.12, 1.967), point(i, 1.12, 1.967)],
        i % 2 ? red : white,
      )
    }
  })
  for (let x of [-0.522, 0.522]) wheel(q, x, 0.185, 0, 0.185, Math.sign(x), true)
  sign(q, 3, 0, 0.676, -0.259, 0.995, 0.182, PI)
  sign(q, 4, 0, 0.47, -0.259, 0.763, 0.112, PI)
}
export function party(s, star, photog) {
  model(star.node, (b) => {
    for (let j = 0; j < 6; j++) {
      const r = 0.61 - 0.071 * j
      b.cyl(
        0,
        0.058 + j * 0.142,
        0,
        r,
        0.162,
        [0xae5273, 0xd9889f, 0xbe597f, 0xe597ad, 0xe289a8, 0xf1b8be][j],
        32,
        0,
        r - 0.091,
      )
      for (let i = 0; i < 25; i++)
        ball(
          b,
          r * Math.cos((i * TAU) / 25),
          0.077 + j * 0.142,
          r * Math.sin((i * TAU) / 25),
          0.018,
          0.019,
          0.018,
          0xffdece,
          0,
          6,
        )
    }
    b.cyl(0, 0.876, 0, 0.199, 0.069, 0xe3b170, 26)
    ball(b, 0, 1.126, 0, 0.201, 0.269, 0.164, 0xdc85a3)
    for (let x of [-0.078, -0.039, 0, 0.039, 0.078])
      ball(b, x, 1.751 + 0.024 * Math.cos(32 * x), 0.07, 0.015, 0.042, 0.017, 0xe4bb61)
  })
  const balloons = group(star.node, 0.33, 1.043, 0.23)
  model(balloons, (b) => {
    for (let i = 0; i < 4; i++) {
      const x = i * 0.213 - 0.11,
        y = 1.24 + 0.282 * Math.sin(i * 2),
        z = (i % 2) * 0.15
      rod(b, [0, 0, 0], [x, y, z], 0.0035, white)
      ball(b, x, y, z, 0.156, 0.198, 0.151, i % 2 ? 0xffdf9d : 0xe6748b, 7, 16)
    }
  })
  sign(balloons, 12, 0.107, 1.495, 0.301, 0.237, 0.096)
  star.left = [0.32, 1.068, 0.23]
  model(photog.node, (b) => {
    b.box(0, 1.566, 0.196, 0.244, 0.154, 0.092, ink)
    lens(b, 0, 1.564, 0.242)
    b.box(0, 1.697, 0.205, 0.077, 0.163, 0.059, ink)
  })
  const flash = model(photog.node, (b) => b.box(0, 1.761, 0.242, 0.113, 0.071, 0.021, white, 0, 4))
  photog.left = [0.09, 1.51, 0.211]
  photog.right = [-0.109, 1.533, 0.209]
  return (t) => {
    balloons.rotation.z = 0.063 * Math.cos(t * 1.2)
    flash.visible = t % 4 > 0.23 && t % 4 < 0.36
    star.right = [-0.21, 1.43 + 0.112 * Math.sin(2 * t), 0.237]
  }
}
export function delivery(a) {
  const base = group(a.node, 0, -0.39, 0)
  shadow(base, 1.06, 2.8)
  model(base, (b) => {
    ball(b, 0, 0.562, -0.124, 0.196, 0.119, 0.526, ink)
    for(let s of [-1,1]){
      rod(b,[s*.075,.28,-.658],[s*.082,.36,.09],.032,0x363837)
      rod(b,[s*.083,.29,-.605],[s*.114,.58,-.438],.023,steel)
      rod(b,[s*.065,.276,.658],[s*.101,.861,.418],.024,steel)
      ball(b,s*.13,.358,.085,.053,.119,.134,0x484848)
      for(let j=0;j<6;j++)b.box(s*.124,.395+j*.018,.124,.108,.009,.148,steel)
      ball(b,s*.155,.731,-.765,.038,.034,.042,amber,2)
      ball(b,s*.156,.792,.48,.028,.032,.045,amber,2)
    }
    b.box(0,.712,-.766,.197,.076,.028,red,0,4)
    rod(b,[-.132,.222,.078],[-.165,.393,-.791],.039,steel,.067)
    rod(b,[-.165,.393,-.791],[-.166,.397,-.805],.045,ink,.045)
    ball(b,0,.573,.672,.1,.039,.197,red,7)
    ball(b, 0, 0.59, 0.276, 0.169, 0.17, 0.24, red)
    rod(b, [0, 0.343, 0.348], [0, 0.841, 0.439], 0.101, red)
    rod(b, [0, 0.812, 0.424], [0, 0.282, 0.669], 0.048, steel)
    rod(b, [-0.356, 0.872, 0.371], [0.356, 0.872, 0.371], 0.024, ink)
    for (let s of [-1, 1]) {
      rod(b, [s * 0.25, 0.873, 0.399], [s * 0.338, 1.119, 0.461], 0.01, ink)
      ball(b, s * 0.338, 1.119, 0.461, 0.068, 0.039, 0.029, ink)
    }
    ball(b, 0, 0.785, 0.514, 0.105, 0.081, 0.074, white, 4)
    b.box(0, 0.666, -0.515, 0.397, 0.143, 0.423, ink)
    b.box(0, 0.937, -0.513, 0.515, 0.483, 0.5, 0x0c9775)
    b.box(0, 1.127, -0.513, 0.543, 0.061, 0.531, 0x034139)
    ball(b, 0, 1.598, 0, 0.161, 0.189, 0.166, ink)
    ball(b, 0, 1.598, 0.068, 0.161, 0.093, 0.152, 0x434c55, 3)
  })
  for (let s of [-1, 1]) sign(base, 5, s * 0.26, 0.946, -0.514, 0.462, 0.132, (s * PI) / 2)
  const wheels = [-1, 1].map((s) => wheel(base, 0, 0.275, s * 0.658, 0.272, 1, true))
  a.seat = 1
  a.left = [0.258, 1.257, 0.375]
  a.right = [-0.258, 1.257, 0.375]
  return (d) => wheels.forEach((w) => (w.rotation.x = d / 0.272))
}
