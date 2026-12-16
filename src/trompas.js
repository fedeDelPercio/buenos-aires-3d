import { mix, clamp, TAU, rect } from './engine.js'

// Each row is a different longitudinal section in metres. The upper lip, leading edge,
// shoulder radius, reach of the lamp and grille stations come from the model's silhouette.
const sections = [
  // edge height, shoulder height, wrap depth, crown, inset, nose, lamp, DRL, grille, plate
  [
    0.808,
    0.878,
    0.483,
    0.044,
    0.092,
    0.152,
    [0.328, 0.88, 0.582, 0.726, 0.176],
    0.2,
    [
      [0.553, 0.351],
      [0.612, 0.39],
      [0.706, 0.457],
      [0.742, 0.436],
    ],
    0.377,
  ],
  [
    0.817,
    0.89,
    0.396,
    0.031,
    0.073,
    0.128,
    [0.378, 0.92, 0.634, 0.766, 0.122],
    0.78,
    [
      [0.248, 0.3],
      [0.313, 0.395],
      [0.59, 0.49],
      [0.722, 0.437],
    ],
    0.395,
  ],
  [
    0.752,
    0.848,
    0.695,
    0.034,
    0.115,
    0.255,
    [0.367, 0.957, 0.531, 0.625, 0.224],
    0.38,
    [
      [0.359, 0.364],
      [0.398, 0.434],
      [0.545, 0.375],
      [0.591, 0.315],
    ],
    0.283,
  ],
  null,
  [
    0.801,
    0.908,
    0.455,
    0.044,
    0.084,
    0.146,
    [0.322, 0.827, 0.528, 0.705, 0.171],
    0.29,
    [
      [0.481, 0.051],
      [0.595, 0.268],
      [0.694, 0.381],
    ],
    0.361,
  ],
  [
    0.702,
    0.819,
    0.55,
    0.061,
    0.098,
    0.233,
    [0.317, 0.944, 0.543, 0.631, 0.17],
    0.14,
    [
      [0.185, 0.546],
      [0.213, 0.622],
      [0.393, 0.517],
      [0.487, 0.417],
    ],
    0.383,
  ],
  [
    1.026,
    1.039,
    0.294,
    0.019,
    0.041,
    0.069,
    [0.39, 0.77, 0.646, 0.938, 0],
    0.1,
    [
      [0.646, 0.486],
      [0.682, 0.516],
      [0.918, 0.516],
      [0.952, 0.483],
    ],
    0.376,
  ],
]
const black = 0x101217,
  chrome = 0xc3ccd2,
  steel = 0x575e68
export function frontEnd({ g, trim, detail, col, type, L, half, front, cross, side, hood }) {
  const model = type === 3 ? 0 : type,
    jeep = model === 6,
    toyota = model === 4 || model === 5,
    focus = model === 2
  const [lip, wing, depth, crown, inset, round, lens, lightCut, grille, plateY] = sections[model]
  const s = side
  const width = half - 0.014
  const ax = (u) => width * (u + (1 - round) * u * (1 - u))
  const inv = (x) => {
    const a = 1 - round
    return (1 + a - Math.sqrt(Math.max(0, (1 + a) ** 2 - (4 * a * x) / width))) / (2 * a)
  }
  const rim = (u) => mix(lip, wing, u ** 1.66) + crown * Math.exp(-(((u - 0.736) * 6) ** 2))
  const radius = (u, y) =>
    L -
    0.033 -
    depth * (focus ? .407*u*u+.593*u**3.11 : 0.28 * u * u + 0.72 * u ** (jeep ? 5.5 : 3.68)) -
    inset * clamp((y - 0.489) / 0.43) ** 2 -
    0.088 * clamp((0.36 - y) / 0.2) ** 2
  const point = (u, y, out = 0) => [s * (ax(u) + out * u ** 3), y, radius(u, y) + out * (1 - 0.53 * u ** 3)]
  const at = (x, y, out) => point(inv(x), y, out)
  const edge = (u, i) => {
    const H = rim(u)
    const y = [0.166, 0.235, 0.312, 0.423, 0.499, mix(0.5, H, 0.48), H - 0.029, H][i]
    const p = point(u, y)
    p[0] -= s * [0.064, 0.029, 0.005, 0.0, 0.0, 0.003, 0.015, 0.036][i] * u ** 2
    return p
  }
  const strip = (b, fn, start, end, n, c, fx = 0) => {
    const offset = b.n.length
    for (let i = 0; i < n; i++) {
      const u = mix(start, end, i / n),
        v = mix(start, end, (i + 1) / n)
      b.face([fn(u, 0), fn(v, 0), fn(v, 1), fn(u, 1)], c, fx)
    }
    // Average adjoining panel normals across the curve; retain the stamped contour between strips.
    if (fx === 7)
      for (let i = 1; i < n; i++) {
        const a = offset + 12 * i,
          before = a - 9
        const vec = [0, 1, 2].map((k) => b.n[a + k] + b.n[before + k])
        const d = Math.hypot(...vec) || 1
        for (let k = 0; k < 3; k++)
          for (let index of [a, a + 9, before, before + 3]) b.n[index + k] = vec[k] / d
      }
  }
  const groove = (b, fn, start, end, n, c, fx = 0, thick = 0.006) =>
    strip(
      b,
      (u, t) => {
        const [x, y, z] = fn(u)
        return [x, y + thick * t, z]
      },
      start,
      end,
      n,
      c,
      fx,
    )
  for (let j = 0; j < 7; j++) {
    const dark = j === 0 || (jeep && j < 4)
    strip(g, (u, t) => edge(u, j + t), 0, 1, 14, dark ? 0x26282d : col, dark ? 0 : 7)
  }
  const base = cross(front)
  const fender = (t, j) => {
    const a = base[Math.min(6, j)],
      b = edge(1, j),
      k = Math.sin(t * Math.PI)
    return [
      mix(a[0], b[0], t) + s * (j === 6 ? 0.025 : 0.012) * k,
      mix(a[1], b[1], t) + k * (j > 4 ? 0.04 : 0.009),
      mix(a[2], b[2], t),
    ]
  }
  for (let j = 0; j < 7; j++)
    strip(
      g,
      (t, k) => fender(t, j + k),
      0,
      1,
      6,
      j === 0 || (jeep && j < 2) ? 0x28292c : col,
      j === 0 || (jeep && j < 2) ? 0 : 7,
    )
  const bonnet = (u, t) => {
    const a = hood(front, (s * ax(u)) / width),
      b = edge(u, 7),
      k = Math.sin(t * Math.PI)
    const ridge = Math.exp(-(((u - (focus?.448-.144*t:.596+.064*t)) * 14) ** 2))
    return [
      mix(a[0], b[0], t) + s * 0.012 * k * u,
      mix(a[1], b[1], t) + k * (crown * (1 - u) + (focus?.009:.04) * u + (focus?.043:.018) * ridge),
      mix(a[2], b[2], t),
    ]
  }
  // Shoulder and top share a continuous boundary, including under the cowl.
  for (let j = 0; j < 6; j++) {
    strip(g, (u, t) => bonnet(u, (j + t) / 6), 0, 1, 14, col, 7)
    const a = j / 6,
      b = (j + 1) / 6
    g.face([bonnet(1, a), bonnet(1, b), fender(b, 7), fender(a, 7)], col, 7)
  }
  strip(
    detail,
    (t, k) => {
      const p = bonnet((focus?.593-.155*t:.654+.031*t)+.007*k,t)
      p[1] += 0.0026
      return p
    },
    0.02,
    0.992,
    10,
    0x444447,
  )
  if(focus){
    focusFront({s,point,at,strip,groove,optic,g,detail,trim,rim})
    return
  }
  groove(detail, (u) => point(u, rim(u) - 0.028, 0.005), 0, 0.79, 14, 0x3c3939, 0, 0.004)
  function intake(rows, border, slats, texture = false) {
    for (let j = 1; j < rows.length; j++) {
      const [y, w] = rows[j - 1],
        [Y, W] = rows[j]
      strip(g, (u, t) => at(u * (t ? W : w), t ? Y : y, 0.009), 0, 1, 7, black)
      strip(g, (t, k) => at(mix(w, W, t) + 0.014 * k, mix(y, Y, t), 0.036 - 0.022 * k), 0, 1, 3, border)
      for (let i = 0; i < slats; i++) {
        const t = (i + 0.4) / slats,
          dx = mix(w, W, t),
          h = mix(y, Y, t)
        groove(detail, (u) => at(u, h, 0.019), 0, dx, 6, texture ? 0x525965 : 0x30343b, 0, 0.008)
      }
    }
    for (const [y, w] of [rows[0], rows.at(-1)])
      groove(g, (u) => at(u, y, 0.027), 0, w, 7, border, 0, 0.012)
  }
  intake(grille, jeep ? steel : focus || toyota ? chrome : 0x282a2e, jeep ? 0 : 3, focus || model === 1)
  if (model !== 1 && model !== 5)
    intake(
      [
        [0.209, jeep ? 0.46 : 0.536],
        [0.257, 0.486],
        [jeep ? 0.431 : 0.405, focus ? 0.29 : 0.389],
      ],
      0x22252b,
      2,
    )
  if (jeep) {
    for (let j = 0; j < 4; j++) {
      const x = j * 0.137
      for (const [w, h, c, z] of [
        [0.059, 0.147, chrome, 0.041],
        [0.05, 0.136, black, 0.046],
      ]) {
        const ring = (a) =>
          at(
            Math.max(0, x + w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.54),
            0.794 + h * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.54,
            z,
          )
        for (let i = 0; i < 16; i++)
          g.face([at(x, 0.794, z), ring((i * TAU) / 16), ring(((i + 1) * TAU) / 16)], c)
      }
    }
  } else if (model === 5)
    intake(
      [
        [0.542, 0.092],
        [0.579, 0.279],
        [0.64, 0.378],
      ],
      0x28292b,
      1,
    )
  function optic(u, y, w, h, depth, main) {
    const layers = main
      ? [
          [1, black, 0],
          [0.89, chrome, 0.003],
          [0.79, 0x353a41, 0.007],
          [0.54, 0x798797, 0.011],
          [0.34, 0xbfcdd4, 0.013],
        ]
      : [
          [1, 0x171b1e, 0],
          [0.67, chrome, 0.004],
          [0.5, 0x414756, 0.007],
        ]
    for (const [r, c, d] of layers) {
      const b = r === 1 || r === 0.54 ? g : detail
      const arc = (a) => point(u + w * r * Math.cos(a), y + h * r * Math.sin(a), depth + d)
      for (let i = 0; i < 14; i++)
        b.face(
          [point(u, y, depth + d + 0.002), arc((i * TAU) / 14), arc(((i + 1) * TAU) / 14)],
          c,
          main && r === 0.54 ? 2 : 0,
        )
    }
  }
  if (jeep) {
    optic(0.601, 0.786, 0.144, 0.159, 0.039, true)
    optic(0.585, 0.37, 0.081, 0.082, 0.026, false)
  } else {
    const [begin, end, low, high, rise] = lens
    const atLens = (t, k, out = 0.024) => {
      const u = mix(begin, end, t)
      const line = low + rise * t ** (focus ? 1.65 : 1.18)
      const tall = (high - low) * (1 - 0.97 * t ** (focus ? 1.45 : 2.55)) * (0.65 + 0.35 * clamp(t * 6))
      const y = line + tall * k - 0.022 * Math.sin(t * Math.PI)
      return point(u, y, out)
    }
    strip(g, (t, k) => atLens(t, k, 0.02), 0, 1, 12, 0x141922)
    strip(g, (t, k) => atLens(t, 0.091 + 0.823 * k, 0.025), 0.034, 0.97, 12, 0x465362)
    strip(detail, (t, k) => atLens(t, 0.175 + 0.54 * k, 0.027), 0.044, 0.884, 11, 0x26303e)
    strip(g, (t, k) => atLens(t, lightCut + 0.104 * k, 0.032), 0.044, 0.96, 11, 0xcbd3da, 2)
    for (const t of [0.206, 0.423]) {
      const [x, y] = atLens(t, 0.55)
      optic(mix(begin, end, t), y, 0.043, (high - low) * 0.304, 0.034, true)
    }
    if (model === 1) {
      strip(
        g,
        (t, k) => point(0.728 - 0.081 * t + 0.018 * k, 0.69 - 0.383 * t, 0.028),
        0,
        1,
        9,
        0xebf4fc,
        2,
      )
      for (let i = 0; i < 3; i++)
        strip(
          detail,
          (t, k) => atLens(0.151 + i * 0.17 + 0.037 * k - 0.035 * t, t, 0.054),
          0.18,
          0.86,
          3,
          0xf5f8fc,
          2,
        )
    } else {
      const u = focus ? 0.568 : 0.574
      strip(
        g,
        (t, k) => point(u - 0.081 + 0.18 * t, 0.244 + 0.026 * t + k * (0.08 + 0.09 * t), 0.022),
        0,
        1,
        6,
        0x17191c,
      )
      optic(u, 0.323, 0.05, 0.046, 0.037, false)
    }
  }
  // Use only the decal of the marque and plate. The body, lenses and grille
  // remain three-dimensional even if the decals are disabled.
  if (s === 1) {
    const h = [0.649, 0.628, 0.648, 0, 0.594, 0.592, 0.993][model]
    const w = [0.135, 0.088, 0.129, 0, 0.102, 0.102, 0.118][model]
    trim.panel(
      0,
      h,
      radius(0, h) + 0.049,
      w,
      model === 2 || jeep ? 0.05 : 0.083,
      0,
      0xffffff,
      27,
      rect(0, model, 1, 1),
    )
    trim.panel(0, plateY, radius(0, plateY) + 0.041, 0.404, 0.134, 0, col, 28, rect(0, model, 1, 1))
  }
}
// Focus III sedán. Each optical surface follows the bumper curvature.
// Atlas coordinates below refer to individual pieces of glass, not a nose panel.
function focusFront({s,point,at,strip,groove,optic,g,detail,trim,rim}){
 const tex=(p,fx,uv)=>trim.face(p,0xffffff,fx,uv)
 const graphite=0x21262c, seal=0x11141b, silver=0xdce2e7
 // Six-sided aperture with a rolled bright lip, black liner and inset grille.
 const mouth=[[.373,.342],[.381,.394],[.399,.441],[.428,.47],[.456,.477],[.482,.468],[.597,.365],[.621,.323],[.632,.278]]
 for(let j=1;j<mouth.length;j++){
   const [y,w]=mouth[j-1],[Y,W]=mouth[j]
   const skin=(u,v,d=0)=>at(u*mix(w,W,v),mix(y,Y,v),d)
   strip(g,(u,v)=>skin(u,v,.014),0,1,10,seal)
   for(let i=0;i<10;i++){
     const coord=(u,v)=>[.75+s*.165*u*mix(w,W,v)/.477,.469+.189*(mix(y,Y,v)-.373)/.259]
     const A=i/10,B=(i+1)/10
     tex([skin(A,0,.018),skin(B,0,.018),skin(B,1,.018),skin(A,1,.018)],24,[...coord(A,0),...coord(B,0),...coord(B,1),...coord(A,1)])
   }
   for(const [a,b,d,D,c] of [[0,.009,.019,.034,graphite],[.009,.019,.034,.038,silver],[.019,.028,.038,.007,0x60666a]]){
     strip(g,(t,k)=>at(mix(w,W,t)+(k?b:a),mix(y,Y,t),k?D:d),0,1,2,c)
   }
 }
 for(const [y,w,v] of [[.373,.349,-1],[.632,.287,1]]){
   strip(g,(u,t)=>at(u,y+v*(.002+t*.012),.035-.006*t),0,w,9,silver)
   groove(g,u=>at(u,y-v*.003,.034),0,w,12,graphite)
 }
 // Upper lamps sweep out onto the wings with a shallow facet under the brow.
 const sections=[
 // station, lower and upper glass edges, sample x and y in the right lens
 [.329,.638,.648,571,83,82],[.359,.583,.679,577,92,74],
 [.405,.543,.705,586,105,65],[.45,.545,.722,594,106,59],
 [.505,.557,.741,603,103,52],[.57,.573,.756,615,100,43],
 [.641,.601,.779,626,97,36],[.707,.639,.794,632,91,30],
 [.769,.688,.804,636,82,27],[.831,.747,.819,637,64,23],[.912,.826,.829,638,29,21]]
 for(let i=1;i<sections.length;i++){
   const L=sections[i-1],R=sections[i]
   const f=(t,k,z)=>{const r=t?R:L;return point(r[0],mix(r[1],r[2],k),z)}
   const sample=(r,k)=>[(s>0?r[3]:962-r[3])/642,1-mix(r[4],r[5],k)/321]
   strip(g,(t,k)=>f(t,k,.013),0,1,1,seal)
   for(let j=0;j<4;j++){
     const a=.049+.22*j,b=a+.22,D=h=>.021+.009*Math.sin(h*3.14159)
     tex([f(0,a,D(a)),f(1,a,D(a)),f(1,b,D(b)),f(0,b,D(b))],25,[...sample(L,a),...sample(R,a),...sample(R,b),...sample(L,b)])
   }
   strip(g,(t,k)=>f(t,.935+.045*k,.025),0,1,1,0xdbe1e6,2)
   strip(g,(t,k)=>f(t,.018+.032*k,.025),0,1,1,0x777d87)
 }
 groove(detail,u=>point(u,rim(u)-.018,.006),0,.464,15,0x48494b,0,.004)
 // Recessed fog lamps and a flared lower intake on the chin spoiler.
 for(const [a,b,c] of [[0,1,graphite],[.071,.919,seal]]){
   strip(g,(t,k)=>{
     const v=mix(a,b,t)
     return point(.482+.213*v,.234+.03*v+(.094+.098*v)*mix(a,b,k),a?.026:.016)
   },0,1,8,c)
 }
 optic(.604,.329,.055,.048,.039,true)
 strip(g,(u,k)=>at(u*(k?.381:.544),k?.315:.203,.011),0,1,10,seal)
 for(let j=0;j<3;j++)groove(detail,u=>at(u,.229+j*.03,.023),0,.492-j*.039,10,0x4c5258,0,.008)
 for(let i=0;i<6;i++)strip(detail,(u,k)=>at(.056+i*.069+.008*u,.219+.08*k,.019),0,1,1,graphite)
 if(s===1){
   const badge=(a,d)=>atSigned(.082*Math.cos(a),.688+.032*Math.sin(a),d)
   function atSigned(x,y,d){const p=at(Math.abs(x),y,d);p[0]*=Math.sign(x);return p}
   const uv=a=>[.75+.028*Math.cos(a),.765+.029*Math.sin(a)]
   for(let j=0;j<28;j++){
     const a=TAU*j/28,b=TAU*(j+1)/28
     tex([atSigned(0,.688,.027),badge(a,.023),badge(b,.023)],24,[.75,.765,...uv(a),...uv(b)])
   }
   const Z=point(0,.33)[2]
   g.box(0,.302,Z+.023,.422,.145,.061,seal)
   trim.panel(0,.302,Z+.055,.409,.129,0,0xffffff,24,rect(.659,.249,.184,.157))
 }
}

export function wingMirror(d, s, col) {
  const mount = 0x17191f
  d.box(0.839 * s, 0.966, 0.749, 0.157, 0.052, 0.098, mount, 0.18 * s)
  const p = (a, v) => [
    s * (0.952 + 0.111 * Math.cos(a) * v),
    1.007 + 0.06 * Math.sin(a) * v + 0.012 * Math.cos(a),
    0.715 + 0.007 * Math.cos(a),
  ]
  for (let j = 0; j < 14; j++) {
    const a = (j * TAU) / 14,
      b = ((j + 1) * TAU) / 14
    for (let [u, v, t, T, c] of [
      [0.01, 0.88, 0, 0, 0x838d9a],
      [0.88, 1, 0, 0.011, mount],
      [1, 1, 0.011, 0.041, mount],
      [1, 0.87, 0.041, 0.092, col],
      [0.87, 0.38, 0.092, 0.136, col],
      [0.38, 0, 0.136, 0.14, col],
    ]) {
      const pt = (a, r, k) => {
        const v = p(a, r)
        v[2] += k
        return v
      }
      d.face([pt(a, u, t), pt(b, u, t), pt(b, v, T), pt(a, v, T)], c, c === col ? 7 : u === 0.01 ? 3 : 0)
    }
  }
}
