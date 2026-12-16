import { PI, TAU, clamp } from './engine.js'
import { group, model, sign, rod, ball, steel, ink, white, red, amber } from './utileria.js'
export function wheel(parent, x, y, z, r, s, bike = false) {
  const base = group(parent, x, y, z)
  model(base, (b) => {
    const h = r * (bike ? 0.17 : 0.307)
    function disk(a, k, R, c, S = R) {
      rod(b, [a * h * s, 0, 0], [k * h * s, 0, 0], r * R, c, r * S, 24)
    }
    disk(-0.94, 0.75, 1, 0x16161b)
    disk(0.751, 1, 0.999, 0x26252a, 0.91)
    disk(1, 1.014, 0.695, 0x10141d)
    disk(1.02, 1.06, 0.622, steel)
    disk(1.07, 1.084, 0.544, 0x383943)
    for (let i = 0; i < 8; i++) {
      let a = (TAU * i) / 8
      rod(
        b,
        [s * h * 1.09, 0, 0],
        [s * h * 1.077, r * 0.574 * Math.cos(a), r * 0.574 * Math.sin(a)],
        r * 0.046,
        bike ? 0x888489 : 0xc1c5ca,
        r * 0.098,
        6,
      )
    }
    disk(1.1, 1.18, 0.278, bike ? ink : steel)
    disk(1.18, 1.205, 0.143, ink)
    if (bike) {
      disk(-.938,-1,.97,0x242529,.878)
      disk(-1.002,-1.03,.75,steel)
      disk(-1.036,-1.05,.641,0x282828)
      disk(-1.051,-1.135,.338,steel)
      for(let i=0;i<12;i++){
        const a=TAU*i/12
        rod(b,[-h*1.1,0,0],[-h*1.08,r*.66*Math.cos(a),r*.66*Math.sin(a)],.009,steel,.006)
      }
    }
  })
  return base
}
// Cross sections include the rain gutters, shoulder break and softened corners.
function coach(b, sections, c) {
  const ring = ([z, w, bottom, top, lip = 0.06]) => [
    [-w * 0.91, bottom, z],
    [-w, bottom + 0.095, z],
    [-w, top - lip, z],
    [-w * 0.925, top - 0.012, z],
    [-w * 0.62, top, z],
    [w * 0.62, top, z],
    [w * 0.925, top - 0.012, z],
    [w, top - lip, z],
    [w, bottom + 0.095, z],
    [w * 0.91, bottom, z],
  ]
  const rows = sections.map(ring)
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i],
      d = rows[i + 1]
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length
      if (d) b.face([a[j], a[k], d[k], d[j]], c, 7)
      if (i === 0 || !d) b.face([a[j], a[k], [0, (a[0][1] + a[4][1]) / 2, a[0][2]]], c, 7)
    }
  }
}
export function eventCar(root, van) {
  const shell = group(root),
    panes = group(shell),
    tyres = []
  const color = van ? 0xf2f5ed : 0xc12d23,
    green = 0x007955
  const lamps = [group(shell), group(shell)]
  const w = van ? 0.993 : 0.768
  const zf = van ? 1.734 : 1.063,
    zb = van ? -1.795 : -1.166,
    r = van ? 0.369 : 0.279
  const windowColor = 0x233642
  model(shell, (b) => {
    if (van) {
      coach(
        b,
        [
          [-2.8, 0.951, 0.36, 2.465, 0.15],
          [-2.68, 0.995, 0.285, 2.57, 0.19],
          [0.648, 0.994, 0.285, 2.55, 0.19],
        ], white)
      coach(b,[
          [0.61, 0.994, 0.285, 1.464],
          [1.344, 0.978, 0.315, 1.463],
          [2.095, 0.962, 0.32, 1.434],
          [2.681, 0.912, 0.354, 1.113],
          [2.809, 0.845, 0.36, 0.885],
        ],
        white,
      )
      coach(b,[[.618,.994,2.296,2.55,.13],[1.233,.958,2.294,2.496,.1],[1.495,.902,2.307,2.391,.056]],white)
      b.box(0,1.87,.659,1.875,.925,.018,0x353945)
      b.box(0,1.839,.678,.91,.51,.03,ink)
      b.box(0,1.839,.702,.82,.42,.02,0x425464,0,3)
      b.box(0, 2.606, -0.68, 1.24, 0.201, 1.384, 0xd2d7dc)
      for (let i = 0; i < 9; i++) b.box(0, 2.711, -1.2 + i * 0.118, 0.942, 0.012, 0.049, 0x818587)
      b.box(0, 2.59, 0.92, 1.668, 0.077, 0.373, ink)
      for (let i = 0; i < 2; i++)
        model(lamps[i], (q) => {
          const s = 2 * i - 1
          q.box(s * 0.424, 2.681, 0.92, 0.795, 0.122, 0.308, 0x5fbfff, 0, 4)
          q.box(s * 0.639, 0.873, 2.795, 0.176, 0.082, 0.046, 0x3894ff, 0, 4)
          q.box(s * 0.741, 2.377, -2.807, 0.24, 0.122, 0.063, 0x358bff, 0, 4)
          for (let j = 0; j < 3; j++) q.box(s, 2.325, 0.21 - j * 1.23, 0.04, 0.128, 0.28, 0x4cc4ff, 0, 4)
        })
      b.box(0, 0.452, 2.718, 1.834, 0.327, 0.213, 0x303339)
      b.box(0, 0.862, 2.798, 1.018, 0.341, 0.033, ink)
      for (let j = 0; j < 3; j++) b.box(0, 0.75 + j * 0.091, 2.821, 0.962, 0.022, 0.031, steel)
      rod(b, [0, 0.88, 2.814], [0, 0.88, 2.848], 0.144, steel)
      rod(b, [0, 0.88, 2.85], [0, 0.88, 2.851], 0.129, ink)
      for (let i = 0; i < 3; i++)
        rod(
          b,
          [0, 0.88, 2.86],
          [0.127 * Math.sin((i * TAU) / 3), 0.88 + 0.127 * Math.cos((i * TAU) / 3), 2.86],
          0.013,
          steel,
        )
      b.box(0, 1.152, 2.585, 1.619, 0.16, 0.092, green)
      b.box(0, 0.715, -2.805, 1.87, 0.373, 0.02, green)
      b.box(0, 1.293, -2.81, 0.027, 2.212, 0.02, 0x797d78)
      b.box(0, 0.39, -2.801, 1.915, 0.191, 0.11, ink)
    } else {
      coach(
        b,
        [
          [-1.787, 0.701, 0.31, 0.915],
          [-1.624, 0.756, 0.179, 0.903],
          [-0.9, 0.769, 0.161, 0.863],
          [0.63, 0.766, 0.165, 0.833],
          [1.529, 0.744, 0.208, 0.748],
          [1.774, 0.683, 0.253, 0.702],
        ],
        color,
      )
      coach(
        b,
        [
          [-1.464, .63, 1.271, 1.325, .03],
          [-1.215, .638, 1.277, 1.359, .048],
          [.401, .636, 1.274, 1.354, .052],
          [.546, .619, 1.281, 1.323, .026],
        ],
        color,
      )
      b.box(0, 0.317, 1.764, 1.505, 0.157, 0.165, ink)
      b.box(0, 0.337, -1.789, 1.517, 0.162, 0.167, ink)
      b.box(0, 0.536, 1.78, 0.876, 0.222, 0.042, ink)
      for (let j = 0; j < 5; j++) b.box(0, 0.457 + j * 0.037, 1.81, 0.866, 0.014, 0.026, 0x53585d)
      for (let j = 0; j < 5; j++)
        rod(b, [-0.134 + j * 0.051, 0.461, 1.833], [-0.059 + j * 0.051, 0.624, 1.833], 0.012, steel)
      b.box(0, 0.606, -1.8, 0.64, 0.162, 0.042, ink)
      b.box(0, 0.815, -1.798, 1.391, 0.027, 0.036, ink)
      b.box(0, 1.345, -1.323, 1.289, 0.054, 0.248, ink)
    }
    // Open cab, raised dashboard, steering column and mirrors seen through the glass.
    const driverZ = van ? 1.071 : .037, dashY = van ? 1.505 : .902, seatX = van ? .457 : .351
    b.box(0,dashY-.06,driverZ+.644,w*1.83,.151,.391,0x343840)
    b.box(seatX,dashY+.045,driverZ+.561,.37,.123,.215,ink)
    b.box(0,van?2.193:1.211,van?1.492:.569,.221,.068,.043,ink)
    b.box(0,van?2.25:1.25,van?1.492:.569,.027,.116,.028,ink)
    const R=van?.19:.158
    for(let i=0;i<18;i++){
      const point=a=>[seatX+R*Math.cos(a),dashY+.057+R*Math.sin(a),driverZ+.381+.062*Math.sin(a)]
      rod(b,point(i*TAU/18),point((i+1)*TAU/18),.015,ink)
    }
    for (let s of [-1, 1]) {
      b.box(s*seatX,dashY+.024,driverZ-.163,.461,.501,.128,0x32343a)
      b.box(s*seatX,dashY+.358,driverZ-.179,.256,.206,.124,0x282a30)
      if(van){
        rod(b,[s*.929,1.406,2.019],[s*.915,2.348,1.348],.093,white,.089)
        b.box(s*.958,1.876,.681,.089,.974,.125,white)
        b.box(s*.977,1.425,1.334,.043,.068,1.351,ink)
        b.box(s*.981,1.406,1.314,.033,.106,1.33,white)
        b.box(s*.953,2.298,.973,.082,.091,.617,ink)
        b.box(s*.932,2.332,.968,.096,.079,.674,white)
      }else{
        rod(b,[s*.681,.812,1.125],[s*.606,1.292,.493],.042,color,.038)
        rod(b,[s*.733,.81,-.505],[s*.63,1.315,-.51],.052,ink)
        rod(b,[s*.73,.898,-1.667],[s*.61,1.303,-1.371],.077,color)
        b.face([[s*.745,.891,-1.733],[s*.76,.881,-1.492],[s*.641,1.29,-1.251],[s*.628,1.291,-1.45]],color,7)
        rod(b,[s*.759,.9,-1.526],[s*.754,.846,1.037],.018,ink)
        rod(b,[s*.639,1.301,-1.36],[s*.632,1.301,.49],.017,color)
        b.box(s*.321,.964,-.996,.482,.298,.182,ink)
      }
      if (van) {
        b.box(s * w, 0.814, -0.367, 0.021, 0.664, 4.756, green)
        b.box(s * w, 0.421, -0.343, 0.028, 0.123, 4.847, 0x29313b)
        b.box(s * w, 1.223, -0.514, 0.021, 0.073, 4.418, 0x99d945)
        for (let j = 0; j < 12; j++) b.box(s * 1.006, 0.631, -2.42 + j * 0.37, 0.017, 0.135, 0.18, 0xc3db5d)
        for (let z of [-2.55, -0.096, 0.594]) b.box(s * 0.998, 1.443, z, 0.019, 1.873, 0.016, 0x515953)
        b.box(s * 1.004, 1.355, 0.831, 0.043, 0.068, 0.23, ink)
        b.box(s * 0.762, 0.92, 2.727, 0.396, 0.228, 0.099, 0xffe7ba, 0, 4)
        b.box(s * 0.792, 1.044, 2.719, 0.252, 0.051, 0.081, amber, 0, 2)
        b.box(s * 0.836, 1.153, -2.816, 0.137, 0.875, 0.046, red, 0, 4)
        b.box(s * 0.837, 1.29, -2.844, 0.136, 0.081, 0.018, white, 0, 2)
        b.box(s * 0.932, 2.282, 0.875, 0.064, 0.18, 0.117, amber)
        b.box(s * 1.086, 1.484, 1.721, 0.335, 0.069, 0.084, ink)
        b.box(s * 1.23, 1.648, 1.731, 0.214, 0.429, 0.136, ink)
        b.box(s * 1.23, 1.648, 1.66, 0.187, 0.39, 0.014, steel)
      } else {
        b.box(s * 0.534, 0.552, 1.762, 0.246, 0.164, 0.068, 0xffebba, 0, 2)
        b.box(s * 0.685, 0.553, 1.754, 0.069, 0.161, 0.044, amber, 0, 2)
        b.box(s * 0.565, 0.56, -1.791, 0.3, 0.144, 0.059, 0xc32c20, 0, 4)
        b.box(s * 0.656, 0.572, -1.825, 0.103, 0.114, 0.012, amber)
        b.box(s * 0.77, 0.472, 0, 0.032, 0.068, 3.322, ink)
        b.box(s * 0.765, 0.714, -0.394, 0.029, 0.033, 0.152, ink)
        b.box(s * 0.767, 0.562, -0.51, 0.01, 0.562, 0.012, 0x502322)
        b.box(s * 0.753, 0.853, 0.765, 0.153, 0.036, 0.041, ink)
        b.box(s * 0.861, 0.884, 0.768, 0.148, 0.092, 0.118, ink)
        for (let i = 0; i < 3; i++) b.box(s * 0.721, 0.74, -1.545 + i * 0.07, 0.028, 0.069, 0.037, ink)
      }
      for (let z of [zf, zb]) {
        const x = s * w
        rod(b, [x - 0.024 * s, r, z], [x + 0.023 * s, r, z], r * 1.103, ink, r * 1.103, 24)
        for (let i = 0; i < 13; i++) {
          const a = (PI * i) / 13,
            A = (PI * (i + 1)) / 13
          rod(
            b,
            [x + 0.03 * s, r + r * 1.113 * Math.sin(a), z + r * 1.113 * Math.cos(a)],
            [x + 0.03 * s, r + r * 1.113 * Math.sin(A), z + r * 1.113 * Math.cos(A)],
            0.021,
            van ? ink : 0x461f1f,
          )
        }
      }
    }
  })
  for (let s of [-1, 1]) {
    for (let z of [zf, zb]) tyres.push(wheel(root, s * (w - 0.026), r, z, r, s))
    if (van) {
      sign(shell, 6, s * 1.013, 0.947, -1.25, 2.366, 0.358, (s * PI) / 2)
      sign(shell, 16, s * 1.016, 1.789, -0.588, 0.773, 0.395, (s * PI) / 2)
      sign(shell, 14, s * 1.012, 0.922, 1.029, 0.807, 0.169, (s * PI) / 2)
      model(shell, (b) => {
        b.box(s * 1.013, 1.801, -1.776, 0.031, 0.818, 0.259, green)
        b.box(s * 1.014, 1.801, -1.776, 0.036, 0.259, 0.818, green)
      })
    } else sign(shell, 9, s * 0.776, 0.583, -0.043, 0.561, 0.09, (s * PI) / 2)
  }
  model(panes, (b) => {
    if (van) {
      b.face(
        [
          [-0.88, 1.437, 2.123],
          [0.88, 1.437, 2.123],
          [0.867, 2.315, 1.485],
          [-0.867, 2.315, 1.485],
        ],
        windowColor,
        3,
      )
      for (let s of [-1, 1]) {
        b.face(
          [
            [s * 1.005, 1.46, 0.713],
            [s * 0.985, 1.46, 1.934],
            [s * 0.966, 2.299, 1.337],
            [s * 1.008, 2.299, 0.713],
          ],
          windowColor,
          3,
        )
        b.box(s * 0.468, 1.802, -2.816, 0.715, 0.765, 0.011, windowColor, 3)
      }
    } else {
      b.face(
        [
          [-0.696, 0.859, 1.116],
          [0.696, 0.859, 1.116],
          [0.594, 1.302, 0.526],
          [-0.594, 1.302, 0.526],
        ],
        windowColor,
        3,
      )
      b.face(
        [
          [-0.687, 0.928, -1.751],
          [0.687, 0.928, -1.751],
          [0.613, 1.284, -1.446],
          [-0.613, 1.284, -1.446],
        ],
        windowColor,
        3,
      )
      for (let s of [-1, 1])
        for (const [back, front, top, tail] of [
          [-0.431, 0.946, 0.423, -0.431],
          [-1.505, -0.525, -0.525, -1.286],
        ]) {
          b.face(
            [
              [s * 0.748, 0.869-back*.021, back],
              [s * 0.748, 0.869-front*.021, front],
              [s * 0.654, 1.28, top],
              [s * 0.654, 1.28, tail],
            ],
            windowColor,
            3,
          )
        }
    }
  }, 'windows')
  if (van) {
    sign(shell, 7, 0, 1.163, 2.644, 1.48, 0.168)
    sign(shell, 6, 0, 0.724, -2.824, 1.53, 0.256, PI)
  } else {
    sign(shell, 10, 0, 0.298, 1.849, 0.377, 0.105)
    sign(shell, 10, 0, 0.609, -1.831, 0.366, 0.11, PI)
    sign(shell, 8, 0.539, 0.743, -1.799, 0.219, 0.068, PI)
  }
  return (o, t) => {
    root.position.set(o.x, 0.053, o.z)
    root.rotation.y = o.a
    for (let q of tyres) q.rotation.x = (o.spin * 0.319) / r
    if (van) {
      lamps[0].visible = t % 1 < 0.46
      lamps[1].visible = t % 1 > 0.5
    } else {
      const beat = (o.trackTime ?? t) / .153
      const bar = beat % 16
      const kick = bar >= 14 && beat % 64 >= 62 ? 14 : bar >= 11 ? 11 : bar >= 8 ? 8 : bar >= 6 ? 6 : 0
      const phase = (bar-kick)*.153
      const pulse = Math.exp(-8*phase)
      shell.position.y = pulse * (.019*Math.sin(34*phase)+.007*Math.sin(126*phase))
      shell.rotation.z = pulse * .013 * Math.cos(27*phase)
    }
  }
}
