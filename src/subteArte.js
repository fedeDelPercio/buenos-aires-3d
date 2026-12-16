import { T, PI, TAU, Batch, canvasTex, rect, scene, material } from './engine.js'
import { group, rod, model } from './utileria.js'
import { barrier } from './city.js'
import { humanModel } from './personas.js'

const ivory = 0xf6f4e5,
  black = 0x171a20,
  dark = 0x353b44,
  steel = 0xbcc1c3,
  paint = 0xb51328,
  yellow = 0xffce13,
  green = 0x61ffad,
  blue = 0x138ec0
export const carLength = 17.7,
  doorsAt = [-5.8, 0, 5.8],
  offsets = [-2, -1, 0, 1, 2, 3].map((i) => i * carLength)
const flat = (b, x, y, z, w, h, d, c, fx = 0) => b.box(x, y, z, w, h, d, c, 0, fx)

function mapArt(i, dir) {
  const places = ['Uruguay', 'Carlos Pellegrini', 'Florida']
  const dest = dir < 0 ? 'Juan Manuel de Rosas' : 'Leandro N. Alem'
  return canvasTex(1024, 2048, (c) => {
    function back(color, y, h) {
      c.fillStyle = color
      c.fillRect(0, y, 1024, h)
    }
    function text(t, x, y, size = 80, col = '#fff', w = 945, font = 700) {
      c.font = font + ' ' + size + 'px Arial'
      c.fillStyle = col
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(t, x, y, w)
    }
    function disk(x, y, r, col) {
      c.fillStyle = col
      c.beginPath()
      c.arc(x, y, r, 0, TAU)
      c.fill()
    }
    const red = '#d51c31',
      black = '#1c2024'
    back(black, 0, 2048)
    back(red, 0, 20)
    text(places[i], 512, 142, 134)
    back(red, 235, 21)
    disk(76, 320, 52, red)
    text('B', 76, 322, 76)
    text(dest + (dir < 0 ? '  →' : '  ←'), 572, 327, 79, 'white', 834)
    back(red, 384, 128)
    text('Salida   ↑     Av. Corrientes', 512, 450, 76)
    back('#e7ecef', 512, 310)
    back(red, 641, 14)
    for (let k = 0; k < 3; k++) {
      const x = 164 + 348 * k
      disk(x, 648, k === i ? 31 : 22, red)
      disk(x, 648, k === i ? 18 : 12, 'white')
      text(places[k], x, 719, 39, black, 292)
      if (k === i) text('ESTÁS ACÁ', x, 571, 34, red, 300)
    }
    text('SUBE', 203, 909, 84, '#66cff4', 322)
    text('Apoyá tu tarjeta', 672, 909, 70, 'white', 537)
    text('Subte', 377, 1109, 132, '#fff', 568)
    disk(790, 1103, 93, red)
    text('B', 790, 1112, 147)
    back('#9eddf8', 1220, 316)
    text('LÍNEA', 211, 1373, 88, black, 321)
    disk(506, 1377, 113, red)
    text('B', 506, 1383, 177)
    text('SUBTE', 816, 1373, 88, black, 291)
    const g = c.createLinearGradient(0, 1536, 1024, 2048)
    g.addColorStop(0, '#063a72')
    g.addColorStop(1, '#4bcadb')
    back(g, 1536, 512)
    disk(811, 1669, 84, '#f4c743')
    for (let j = 0; j < 36; j++) {
      const x = j * 30,
        y = 2017 - 80 - 86 * Math.sin(j * 26.3) ** 2
      c.fillStyle = j % 2 ? '#193e61' : '#295071'
      c.fillRect(x, y, 31, 2018 - y)
      for (let k = y + 8; k < 2004; k += 18) {
        c.fillStyle = '#e3dd9d'
        c.fillRect(x + 6, k, 6, 7)
      }
    }
    text(['Corrientes', 'Buenos Aires', 'Florida'][i], 383, 1665, 108, 'white', 668)
    text(
      ['UNA NOCHE DE TEATRO', 'LA CIUDAD BAJO TUS PIES', 'PASEÁ POR EL CENTRO'][i],
      391,
      1768,
      44,
      'white',
      708,
    )
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(759, 2009)
    c.lineTo(768, 1799)
    c.lineTo(781, 1778)
    c.lineTo(794, 1799)
    c.lineTo(803, 2009)
    c.fill()
  })
}
const cuts = [
  [0, 256],
  [256, 128],
  [384, 128],
  [512, 310],
  [822, 170],
  [992, 228],
  [1220, 316],
  [1536, 512],
]
function label(b, n, x, y, z, w, h, a = PI) {
  const [v, d] = cuts[n]
  b.panel(x, y, z, w, h, a, 0xffffff, 1, rect(0.002, 1 - (v + d - 2) / 2048, 0.996, (d - 4) / 2048))
}
function signs(parent, art, draw) {
  const b = new Batch()
  draw(b)
  const o = new T.Mesh(b.geo(), new T.MeshBasicMaterial({ map: art }))
  o.material.toneMapped = false
  o.layers.set(1)
  parent.add(o)
  return o.material
}
// The same street portal leads back to the correct sidewalk when the passenger exits.
export function entrance(x, z, i) {
  const m = group(scene, x, 0, z)
  model(m, (b) => {
    b.box(0, 0.085, 0, 4.72, 0.16, 1.68, dark)
    b.box(0, 0.164, 0, 4.61, 0.012, 1.56, black)
    for (let j = 0; j < 9; j++)
      b.box(-2.23 + j * 0.24, 0.181 - j * 0.002, 0, 0.204, 0.02, 1.51, j < 4 ? steel : dark)
    for (const side of [-1, 1]) {
      b.box(side * 2.34, 1.55, 0, 0.108, 3.1, 0.101, black)
      b.box(0, 0.99, side * 0.832, 4.8, 0.075, 0.067, steel)
      b.box(0, 0.19, side * 0.832, 4.8, 0.051, 0.061, black)
      for (let j = -12; j <= 12; j++) b.box(j * 0.194, 0.56, side * 0.832, 0.034, 0.83, 0.034, black)
      b.box(0, 2.86, side * 0.808, 4.78, 0.57, 0.066, black)
    }
    b.box(0, 3.218, 0, 4.96, 0.196, 1.92, black)
    flat(b, 0, 3.07, 0, 3.72, 0.041, 0.25, ivory, 1)
    b.cyl(-2.3, 3.1, 0, 0.041, 1.23, black)
    rod(b, [-2.36, 4.16, 0], [-2.24, 4.16, 0], 0.462, paint, 0.462, 24, 1)
  })
  const t = canvasTex(1024, 256, (c) => {
    c.fillStyle = '#17191d'
    c.fillRect(0, 0, 1024, 256)
    c.fillStyle = 'white'
    c.font = 'bold 74px Arial'
    c.fillText('Subte', 31, 96)
    c.fillText(i ? 'Florida' : 'Uruguay', 436, 96)
    c.fillStyle = '#df1134'
    c.beginPath()
    c.arc(332, 66, 52, 0, TAU)
    c.fill()
    c.fillStyle = 'white'
    c.font = 'bold 76px Arial'
    c.fillText('B', 304, 93)
    c.fillStyle = '#df1134'
    c.fillRect(0, 129, 128, 127)
    c.fillStyle = 'white'
    c.font = 'bold 114px Arial'
    c.fillText('B', 23, 232)
  })
  signs(m, t, (b) => {
    for (let s of [-1, 1]) {
      b.panel(0, 2.86, 0.852 * s, 4.74, 0.56, s > 0 ? 0 : PI, ivory, 1, rect(0.002, 0.503, 0.996, 0.494))
      b.panel(-2.3 + 0.071 * s, 4.16, 0, 0.62, 0.62, (s * PI) / 2, ivory, 1, rect(0.002, 0.006, 0.121, 0.487))
    }
  })
  barrier(x - 2.34, z, x + 2.34, z, 0.84)
}

// Dedicated underground light model. The platform has no sun, cloud or rain response.
// fx 1 diffuser, 2 terrazzo, 3 glazed wall tile, 4 tactile strip, 5 polished steel.
function underground() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `attribute vec4 tint;varying vec4 C;varying vec3 P,N,U;
    void main(){C=tint;U=position;N=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);
    P=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec4 C;varying vec3 P,N,U;
    float grain(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){
    vec3 n=normalize(N),v=normalize(cameraPosition-P);float dist=distance(cameraPosition,P);
    if(dot(v,n)<0.) n=-n;
    float glow=.94+.06*cos(P.x*1.064);
    vec3 a=C.rgb*(.84+.12*n.y+.08*n.z+.06*n.x)*glow;
    if(C.a==1.)a=C.rgb*1.13;
    if(C.a==2.||C.a==3.){
      vec2 xy=C.a==2.?U.xz:vec2(dot(U.xz,abs(n.zx)),U.y);
      vec2 q=xy*(C.a==2.?vec2(2.):vec2(3.6,7.2));
      q.x+=C.a==2.?0.:.5*mod(floor(q.y),2.);
      vec2 d=min(fract(q),1.-fract(q));
      vec2 f=max(vec2(.002),fwidth(xy)*(C.a==2.?2.:5.));
      float grout=min(1.,min(d.x/(.013+f.x),d.y/(.013+f.y)));
      float fade=1.-smoothstep(10.,32.,dist);
      a*=.93+.07*grain(floor(q))-.29*(1.-grout)*fade;
      a+=.055*(grain(floor(xy*178.))-.5)*fade;
      a+=.085*pow(1.-abs(dot(n,v)),3.);
      if(C.a==2.){
        vec2 reflected=P.xz-v.xz*3.22/max(.05,v.y);
        float st=abs(mod(reflected.y+2.92,3.6)-1.8);
        a+=.128*exp(-st*st*9.)*fade*(.66+.34*cos(reflected.x*1.064));
        a*=.73+.27*smoothstep(0.,.66,abs(U.z+6.29));
      }else a*=.68+.32*smoothstep(.02,1.7,U.y);
    }
    if(C.a==4.){
      vec2 uv=fract(U.xz*15.)-.5;
      a+=.14*smoothstep(.18,.29,length(uv))*uv.y*(1.-smoothstep(3.,8.,dist));
    }
    if(C.a==5.){
      vec3 r=reflect(-v,n);
      a*=.83+.17*sin(18.*r.y+r.x*8.);
      a+=.165*pow(abs(r.y),8.);
    }
    a=mix(a,vec3(.029,.04,.056),.68*smoothstep(15.,72.,dist));
    gl_FragColor=vec4(a,1.);
    }`,
  })
}
function build(root, mat, fn) {
  const b = new Batch()
  fn(b)
  const m = new T.Mesh(b.geo(), mat)
  root.add(m)
  m.layers.set(1)
  return m
}
function escalator(root, mat) {
  // The lower landing is z=-10, upper z=-18. Each moving stair is recycled
  // at a hidden comb plate, independently of the passenger's frame rate.
  const runs = []
  for (const s of [-1, 1]) {
    const steps = group(root, s * 0.88, 0, 0)
    build(steps, mat, (b) => {
      for (let j = -1; j <= 20; j++) {
        const z = -18 + 0.4 * j,
          y = 3.6 - 0.18 * j
        b.box(0, y - 0.108, z, 1.54, 0.214, 0.396, 0x565d65)
        flat(b, 0, y - 0.003, z + 0.168, 1.49, 0.013, 0.032, yellow, 1)
        for (let r = -8; r <= 8; r++) b.box(0.084 * r, y - 0.005, z - 0.019, 0.021, 0.019, 0.364, 0x848c91)
      }
    })
    runs.push(steps)
  }
  build(root, mat, (b) => {
    for (const x of [-1.76, 0, 1.76]) {
      const side = (offset, dy) => [x + offset, 3.6 + dy, -18.27]
      const foot = (offset, dy) => [x + offset, dy, -9.8]
      for (const v of [-0.068, 0.068])
        b.face([side(v, -0.397), side(v, 0.99), foot(v, 0.99), foot(v, -0.397)], steel, 5)
      b.face([side(-0.068, 0.99), side(0.068, 0.99), foot(0.068, 0.99), foot(-0.068, 0.99)], dark)
      for (const end of [side, foot])
        b.face([end(-0.068, -0.397), end(0.068, -0.397), end(0.068, 0.99), end(-0.068, 0.99)], steel, 5)
      for (const [dy, col, r] of [
        [1.02, black, 0.062],
        [0.892, steel, 0.032],
        [0.217, 0x3f454b, 0.041],
      ])
        rod(b, [x, 3.6 + dy, -18.27], [x, dy, -9.8], r, col)
    }
    for (const s of [-1, 1]) {
      flat(b, s * 2.07, 3.45, -14.61, 0.47, 6.92, 9.44, ivory, 3)
      b.box(s * 1.802, 3.37, -14, 0.07, 0.15, 8.33, paint)
      rod(b, [s * 1.64, 6.43, -18.33], [s * 1.64, 3.07, -10], 0.053, ivory, 0.053, 12, 1)
    }
    b.box(0, 6.78, -15, 4.2, 0.2, 10.4, 0x4b505a)
    flat(b, 0, 5.15, -10, 4.26, 3.45, 0.18, ivory, 3)
    b.box(0, 5.08, -19.2, 4.2, 3.49, 0.15, dark)
    flat(b, 0, 3.51, -18.7, 3.92, 0.18, 1.52, dark, 5)
    flat(b, 0, 0.015, -9.88, 3.68, 0.054, 0.32, dark, 5)
  })
  return (t) =>
    runs.forEach((o, i) => {
      const dz = 0.4 * ((t * 2.71) % 1) * (i ? -1 : 1)
      o.position.set(i ? 0.88 : -0.88, -dz * 0.45, dz)
    })
}

function commuterPool(root) {
  const meshes = [],
    rig = new T.Object3D()
  const base = material('person')
  const mat = new T.ShaderMaterial({
    vertexShader: base.vertexShader,
    fragmentShader: base.fragmentShader.replace(
      'bool innerDeck=false;',
      `
      float shade=.77+.16*n.y+.075*dot(n,V);
      gl_FragColor=vec4(al.rgb*shade,1.);return;
      bool innerDeck=false;`,
    ),
    uniforms: base.uniforms,
    defines: base.defines,
    side: T.DoubleSide,
  })
  for (let i = 0; i < 6; i++) {
    const g = humanModel([1, 2, 5, 6, 10, 11][i]).geo()
    for (const key of ['gait', 'leftGrip', 'rightGrip']) {
      const n = key === 'gait' ? 4 : 3
      g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(n * 20), n))
    }
    const m = new T.InstancedMesh(g, mat, 20)
    m.layers.set(1)
    m.frustumCulled = false
    meshes.push(m)
    root.add(m)
  }
  return {
    begin() {
      for (const m of meshes) m.count = 0
    },
    put(id, x, z, a, t, pose = 0, walk = 0, vendor = false) {
      const m = meshes[id % 6],
        n = m.count++,
        attr = m.geometry.attributes
      rig.position.set(x, pose === 1 ? -0.035 : 0.02, z)
      rig.rotation.y = a
      rig.scale.setScalar(vendor ? 1 : 0.95 + (id % 5) * 0.019)
      rig.updateMatrix()
      m.setMatrixAt(n, rig.matrix)
      attr.gait.setXYZW(n, t + id * 3.71, walk, 0, pose)
      const rest = pose === 1
      attr.leftGrip.setXYZ(n, ...(vendor ? [0.185, 1.053, 0.318] : rest ? [0.126, 1.017, 0.263] : [0, 0, 0]))
      attr.rightGrip.setXYZ(n, ...(vendor?.right || (rest ? [-0.089, 1.019, 0.291] : [0, 0, 0])))
    },
    end() {
      for (const m of meshes) {
        m.instanceMatrix.needsUpdate = true
        m.geometry.attributes.gait.needsUpdate = true
        m.geometry.attributes.leftGrip.needsUpdate = true
        m.geometry.attributes.rightGrip.needsUpdate = true
      }
    },
  }
}
function gate(root, mat) {
  const arms = []
  build(root, mat, (b) => {
    for (const x of [-1.95, -0.65, 0.65, 1.95]) {
      flat(b, x, 0.5, -6.8, 0.346, 1, 1.03, steel, 5)
      b.box(x, 1.02, -6.8, 0.361, 0.102, 1.034, black)
      b.box(x, 0.149, -6.8, 0.367, 0.277, 1.046, dark)
      b.box(x, 1.19, -6.996, 0.241, 0.324, 0.215, 0x1d2a35)
      flat(b, x, 1.226, -7.114, 0.201, 0.143, 0.022, blue, 1)
      flat(b, x, 1.09, -7.165, 0.193, 0.04, 0.26, 0x45d2ef, 1)
      flat(b, x, 0.838, -7.321, 0.162, 0.065, 0.03, green, 1)
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 16; j++) b.cyl(s * (2.137 + j * 0.124), 0, -6.8, 0.029, 1.147, steel)
  })
  for (const x of [-1.3, 0, 1.3]) {
    const m = group(root, x, 0.715, -6.82)
    arms.push(m)
    build(m, mat, (b) => {
      rod(b, [-0.524, 0, 0], [-0.407, 0, 0], 0.115, dark)
      for (let k = 0; k < 3; k++) {
        const a = (k * TAU) / 3 + 0.151
        rod(b, [-0.472, 0, 0], [0.34, 0.395 * Math.sin(a), 0.395 * Math.cos(a)], 0.031, steel, 0.031, 10, 5)
      }
    })
  }
  return arms
}
function station(root, mat) {
  const step = escalator(root, mat)
  const arms = gate(root, mat)
  build(root, mat, (b) => {
    flat(b, 0, -0.135, -8.14, 8.25, 0.27, 3.78, 0xb5aba3, 2)
    b.box(0, 3.483, -8.04, 8.23, 0.184, 4.71, 0xc1bfaf)
    for (const s of [-1, 1]) {
      flat(b, 4.08 * s, 1.78, -8.07, 0.1, 3.56, 4.27, ivory, 3)
      flat(b, 2.98 * s, 1.762, -10, 2.17, 3.61, 0.142, ivory, 3)
      flat(b, s * 2.8, 3.36, -8, 0.16, 0.09, 3.77, ivory, 1)
    }
    b.box(0, 2.706, -6.785, 4.52, 0.719, 0.174, black)
    for (let a of [-1.7, 1.7]) b.cyl(a, 2.75, -6.785, 0.024, 0.8, steel)
    for (let side of [-1, 1]) {
      const z = 3.3 + side * 3.3
      flat(b, 0, -0.53, z + 3.24 * side, 118, 1.06, 6.48, 0xa0998c, 2)
      flat(b, 0, 0.003, z + side * 0.41, 117, 0.016, 0.46, yellow, 4)
      b.box(0, 0.003, z + side * 0.083, 117, 0.027, 0.121, dark)
      flat(b, 0, 0.003, z + side * 3.74, 117, 0.016, 0.205, 0xe2b035, 4)
      for (let x of [-31.48, 31.48]) {
        flat(b, x, 1.762, z + side * 6.45, 54.9, 3.66, 0.17, 0xd6d3c5, 3)
        b.box(x, 0.24, z + side * 6.34, 54.91, 0.46, 0.09, 0x34434d)
        b.box(x, 2.632, z + side * 6.322, 54.91, 0.146, 0.08, paint)
      }
      if (side === 1) flat(b, 0, 1.76, 12.98, 8.2, 3.64, 0.18, ivory, 3)
      for (let j = -9; j <= 9; j++) {
        const x = 5.9 * j
        flat(b, x, 3.27, z + 1.17 * side, 5.62, 0.056, 0.166, ivory, 1)
        flat(b, x, 3.27, z + 4.63 * side, 5.62, 0.056, 0.166, ivory, 1)
        b.box(x, 3.44, z + 2.91 * side, 0.21, 0.22, 7.34, 0x707676)
        if (j === 0) continue
        const q = z + side * 4.556
        flat(b, x, 1.731, q, 0.566, 3.465, 0.552, 0xcac8bb, 3)
        b.box(x, 0.328, q, 0.59, 0.656, 0.577, dark)
        b.box(x, 3.256, q, 0.756, 0.271, 0.744, 0x858488)
        b.box(x, 1.908, q, 0.588, 0.167, 0.564, paint)
        if (j % 2 === 0) {
          const v = z + 5.84 * side
          for (let k = -1; k <= 1; k++) {
            b.box(x + 2.8 + k * 0.598, 0.42, v, 0.55, 0.082, 0.431, 0x416585)
            b.box(x + 2.8 + k * 0.598, 0.663, v + 0.225 * side, 0.55, 0.464, 0.069, 0x416585)
            b.cyl(x + 2.8 + k * 0.598, 0, v, 0.041, 0.405, steel)
          }
        }
      }
    }
    for (const s of [-1, 1]) {
      flat(b, s * 59, 1.73, -3.23, 0.19, 3.74, 6.52, ivory, 3)
      flat(b, s * 59, 1.73, 9.83, 0.19, 3.74, 6.52, ivory, 3)
    }
    b.box(0, 3.626, 3.3, 118, 0.247, 19.64, 0xb3b7b8)
    for (let j = -9; j <= 9; j++) {
      const x = (j + 0.5) * 5.9
      b.box(x, 1.22, 3.3, 0.183, 4.69, 0.178, dark)
      b.box(x, 3.21, 3.3, 2.136, 0.476, 0.182, 0x575959)
      b.box(x, 3.428, 3.3, 5.91, 0.22, 0.218, dark)
    }
    // Mobile vendor's tray, assorted packets and carrying strap.
    const tray = -3.05
    b.box(2.82, 1.065, tray, 0.65, 0.133, 0.363, 0x653e2d)
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 2; k++)
        b.box(
          2.57 + j * 0.1,
          1.161,
          tray - 0.079 + k * 0.154,
          0.094,
          0.108,
          0.137,
          [yellow, blue, paint, ivory][(j + k) % 4],
        )
    for (const s of [-1, 1])
      rod(b, [2.82 + s * 0.265, 1.104, tray], [2.82 + s * 0.136, 1.43, tray + 0.25], 0.012, dark)
  })
  return { step, arms }
}
function coach(mat, glass, full = true) {
  const q = new T.Group()
  build(q, mat, (b) => {
    b.box(0, -0.057, 0, 17.43, 0.189, 2.969, 0x525662)
    flat(b, 0, 0.043, 0, 17.419, 0.013, 2.91, 0x7c7a7b, 2)
    b.box(0, 2.376, 0, 17.46, 0.173, 2.617, ivory)
    b.box(0, -0.46, 0, 16.8, 0.534, 2.43, dark)
    for (let s of [-1, 1]) {
      const side = s * 1.472
      b.box(0, 2.23, side * 0.95, 17.454, 0.34, 0.251, 0xd0d0c9)
      b.box(0, 2.03, side, 17.45, 0.164, 0.091, yellow)
      b.box(0, 0.102, side, 17.45, 0.158, 0.082, dark)
      flat(b, 0, 2.27, s * 0.616, 16.9, 0.045, 0.176, 0xffffee, 1)
      for (let [x, w] of [
        [-7.636, 2.13],
        [-2.9, 4.31],
        [2.9, 4.31],
        [7.636, 2.13],
      ]) {
        b.box(x, 0.517, side, w, 0.929, 0.1, 0xa0a2a0)
        b.box(x, 0.789, side + s * 0.062, w, 0.286, 0.038, yellow)
        b.box(x, 1.871, side, w, 0.189, 0.106, 0xd7d7cd)
        b.box(x, 0.958, side, w, 0.072, 0.143, black)
        b.box(x, 1.803, side, w, 0.072, 0.143, black)
        b.box(x, 1.22, side - s * 0.027, 0.079, 1.61, 0.152, black)
        for (let k of [-1, 1]) {
          b.box(x + k * (w * 0.5 - 0.048), 1.137, side, 0.144, 1.9, 0.156, 0xbabdb9)
          b.box(x + k * (w * 0.5 - 0.126), 1.385, side, 0.036, 0.796, 0.113, black)
          b.box(x + k * w * 0.25, 1.628, side, w * 0.5 - 0.148, 0.037, 0.112, black)
        }
        b.box(x, 0.277, s * 1.163, w - 0.11, 0.38, 0.47, 0x535760)
        b.box(x, 0.727, s * 1.371, w - 0.14, 0.59, 0.101, 0xa72e34)
        const n = w > 3 ? 7 : 3
        for (let j = 0; j < n; j++) {
          const xx = x + (j - (n - 1) / 2) * ((w - 0.22) / n)
          b.box(xx, 0.461, s * 1.171, (w - 0.22) / n - 0.016, 0.115, 0.486, 0xc84042)
          b.box(xx, 0.768, s * 1.308, (w - 0.22) / n - 0.02, 0.458, 0.097, 0xc84042)
        }
        for (let k of [-1, 1]) {
          const end = x + (w * 0.5 - 0.126) * k
          flat(b, end, 0.641, s * 1.154, 0.062, 1.067, 0.54, 0xdedccc, 5)
          b.cyl(end, 0.15, s * 0.859, 0.027, 2.045, steel, 10, 5)
        }
      }
      rod(b, [-8.4, 2.091, s * 0.841], [8.4, 2.091, s * 0.841], 0.03, steel, 0.03, 8, 5)
      for (let k = -8; k <= 8; k++) {
        b.cyl(k, 1.921, s * 0.841, 0.017, 0.179, ivory)
        b.box(k, 1.929, s * 0.841, 0.148, 0.025, 0.029, ivory)
        if (full) {
          for (let d of [-1, 1]) b.box(k + 0.067 * d, 1.861, s * 0.841, 0.018, 0.119, 0.018, ivory)
          b.box(k, 1.803, s * 0.841, 0.148, 0.019, 0.022, ivory)
        }
      }
      b.box(s * 8.678, 1.127, 0, 0.118, 2.29, 2.852, ivory)
      b.box(s * 8.58, 1.039, 0, 0.122, 2.046, 0.886, steel)
      b.box(s * 8.49, 1.438, 0, 0.078, 0.838, 0.734, black)
      b.box(s * 8.44, 1.438, 0, 0.054, 0.771, 0.681, dark)
      b.box(s * 8.762, 1.073, 0, 0.066, 2.167, 2.88, yellow)
      for (let side of [-1, 1]) {
        b.box(s * 8.797, 1.422, 0.921 * side, 0.048, 0.973, 0.914, black)
        b.box(s * 8.829, 1.422, 0.921 * side, 0.039, 0.878, 0.848, 0x324453)
        flat(b, s * 8.838, 0.55, 0.929 * side, 0.041, 0.197, 0.452, ivory, 1)
      }
      b.box(s * 8.817, 1.145, 0, 0.107, 1.979, 0.798, dark)
      b.box(s * 8.88, 1.44, 0, 0.026, 0.853, 0.718, black)
      b.box(s * 8.917, 1.944, 0, 0.022, 0.147, 0.674, ivory)
    }
    for (let x of doorsAt) {
      flat(b, x, 0.07, -1.457, 1.52, 0.026, 0.15, yellow, 1)
      b.box(x, 2.004, -1.382, 0.106, 0.073, 0.036, paint)
    }
  })
  build(q, glass, (b) => {
    for (const s of [-1, 1])
      for (const [x, w] of [
        [-7.636, 2.13],
        [-2.9, 4.31],
        [2.9, 4.31],
        [7.636, 2.13],
      ])
        b.panel(x, 1.378, s * 1.47, w, 0.85, 0, ivory)
  })
  return q
}
// All leaves on one side move in lockstep. Batch them by opening direction,
// including their glass, to avoid two draw calls for every single door.
function doors(mat, glass, hand) {
  const g = new T.Group()
  build(g, mat, (b) => {
    for (const x of offsets)
      for (const d of doorsAt) {
        const u = x + d + hand * 0.372
        flat(b, u, 0.453, 0, 0.734, 0.811, 0.086, steel, 5)
        b.box(u, 1.902, 0, 0.729, 0.115, 0.092, steel)
        for (let s of [-1, 1]) {
          b.box(u + 0.334 * s, 1.04, 0, 0.07, 1.902, 0.1, steel)
          b.box(u + 0.285 * s, 1.371, 0, 0.031, 0.989, 0.109, black)
          b.box(u, 1.359 + s * 0.484, 0, 0.591, 0.034, 0.105, black)
        }
        b.box(u, 0.769, -0.05, 0.726, 0.086, 0.023, yellow)
      }
  })
  build(g, glass, (b) => {
    for (const x of offsets)
      for (const d of doorsAt) b.panel(x + d + hand * 0.372, 1.36, 0, 0.56, 0.93, 0, ivory)
  })
  return g
}

export function stationArt(x) {
  const root = group(scene, x),
    platform = group(root),
    train = group(root, 0, 0, 1.63)
  const mat = underground()
  const glass = new T.MeshBasicMaterial({
    color: 0x6b899e,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const { step, arms } = station(platform, mat)
  const people = commuterPool(root)
  const artCache = new Map()
  function atlas(i, d) {
    const key = i + ':' + d
    if (!artCache.has(key)) {
      const canvas = mapArt(i, d)
      canvas.colorSpace = T.SRGBColorSpace
      artCache.set(key, canvas)
    }
    return artCache.get(key)
  }
  const initial = atlas(1, -1)
  const boards = signs(platform, initial, (b) => {
    for (const x of [-52, -40, -28, -16, -7, 0, 7, 16, 28, 40, 52]) {
      label(b, 0, x, 1.81, 12.846, 5.68, 1.235)
      label(b, 1, x, 2.746, 12.847, 5.64, 0.638)
      if (x !== 0) {
        label(b, 0, x, 1.82, -6.314, 4.42, 0.968, 0)
        label(b, 2, x, 2.884, -6.312, 4.44, 0.519, 0)
      }
    }
    for (const s of [-1, 1])
      for (const v of [11.51, 22, 34, 46]) {
        const x = v * s
        label(b, 7, x, 1.68, 12.832, 3.1, 1.636)
        label(b, v === 11.51 ? 3 : 7, x, 1.529, -6.292, 3.1, v === 11.51 ? 0.911 : 1.636, 0)
      }
    label(b, 4, 0, 2.7, -6.9, 4.475, 0.697)
    label(b, 2, 0, 2.7, -6.67, 4.46, 0.657, 0)
    label(b, 1, 0, 2.642, -2.86, 4.141, 0.564)
    label(b, 0, 0, 2.642, -2.76, 4.141, 0.564, 0)
    label(b, 2, 0, 2.97, -9.733, 3.58, 0.468, 0)
    label(b, 0, 0, 2.97, -9.817, 3.58, 0.468)
    for (let s of [-1, 1]) {
      label(b, 5, 3.942 * s, 2.34, -8.334, 2.37, 0.612, (-s * PI) / 2)
      label(b, 3, 3.942 * s, 1.499, -8.334, 2.37, 0.746, (-s * PI) / 2)
    }
  })
  const fareArt = canvasTex(1024, 384, (c) => {
    c.fillStyle = '#171b21'
    c.fillRect(0, 0, 1024, 384)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 3; i++)
      for (let lane = 0; lane < 3; lane++) {
        const cx = 214 + 298 * lane,
          cy = i * 128 + 64
        c.fillStyle = '#fff'
        c.font = 'bold 39px Arial'
        c.fillText(i === 1 ? (lane === 2 ? 'Florida' : 'Uruguay') : 'C. Pellegrini', cx, cy - 16, 282)
        c.fillStyle = '#40eea9'
        c.font = 'bold 46px Arial'
        c.fillText('↓', cx, cy + 26)
      }
  })
  fareArt.colorSpace = T.SRGBColorSpace
  const fares = signs(platform, fareArt, (b) => {
    b.panel(0, 2.181, -6.901, 4.464, 0.372, PI, ivory, 1, rect(0, 0.003, 1, 0.326))
  })
  signs(platform, initial, (b) => {
    for (const x of [-1.95, -0.65, 0.65, 1.95])
      b.panel(x, 1.221, -7.129, 0.215, 0.072, PI, ivory, 1, rect(0.012, 1 - 980 / 2048, 0.381, 150 / 2048))
  })
  build(platform, mat, (b) => {
    for (const xx of [-1.673, 1.673]) b.cyl(xx, 2.76, -2.8, 0.023, 0.815, steel)
    b.box(0, 2.64, -2.809, 4.157, 0.581, 0.085, black)
    b.box(0, 2.184, -6.785, 4.52, 0.387, 0.174, black)
    b.box(0, 2.97, -9.776, 3.59, 0.473, 0.069, black)
    for (const s of [-1, 1]) {
      b.box(s * 163, 1.19, -0.728, 208, 4.763, 0.323, 0x373a41)
      b.box(s * 163, 1.19, 7.262, 208, 4.763, 0.323, 0x373a41)
      for (let h = 0; h < 5; h++)
        b.box(s * 163, 0.551 + h * 0.282, -0.54, 208, 0.077, 0.118, h % 2 ? dark : black)
      for (let j = 0; j < 30; j++) {
        const cx = s * (60 + 6 * j)
        b.box(cx, 1.23, -0.517, 0.191, 4.77, 0.261, black)
        b.box(cx, 1.23, 7, 0.191, 4.77, 0.261, black)
        for (const zz of [-0.295, 6.841])
          flat(b, cx, 1.917, zz, 1.162, 0.095, 0.105, j % 2 ? ivory : yellow, 1)
      }
    }
    b.box(0, -1.18, 3.29, 530, 0.126, 9.42, 0x201e1e)
    b.box(0, 3.88, 3.26, 530, 0.216, 9.42, black)
    for (let i = -1; i <= 1; i += 2) {
      for (let z of [1.63, 4.97]) b.box(0, -0.961, z + i * 0.717, 530, 0.162, 0.096, steel)
      b.box(i * 263, 1.2, 3.3, 0.218, 5.317, 8.29, black)
    }
    for (let j = -115; j <= 115; j++) b.box(j * 0.621, -1.084, 3.3, 0.238, 0.082, 6.6, 0x443632)
  })
  const car = coach(mat, glass)
  for (const x of offsets) {
    const c = car.clone()
    train.add(c)
    c.position.x = x
  }
  const slides = [-1, 1].map((hand) => {
    const wing = doors(mat, glass, hand)
    const far = wing.clone()
    far.position.z = 1.421
    wing.position.z = -1.421
    train.add(wing, far)
    return { wing, hand }
  })
  const maps = signs(train, initial, (b) => {
    for (const x of offsets)
      for (const s of [-1, 1]) {
        for (const d of doorsAt) label(b, 3, x + d, 2.123, s * 1.291, 1.764, 0.284, s < 0 ? 0 : PI)
        label(b, 0, x + 2.865, 1.981, s * 1.526, 2.12, 0.232, s > 0 ? 0 : PI)
        label(b, 1, x - 2.865, 1.981, s * 1.526, 2.12, 0.232, s > 0 ? 0 : PI)
      }
  })
  let current = ''
  return {
    root,
    draw(i, dir, t, slideX, carX, opening, gateSpin, eyeX, vendor) {
      if (current !== i + ':' + dir) {
        current = i + ':' + dir
        boards.map = maps.map = atlas(i, dir)
        fares.map.offset.y = (2 - i) / 3
      }
      platform.position.x = slideX
      train.position.x = carX
      train.visible = Math.abs(carX) < 128
      step(t)
      for (let j = 0; j < 3; j++) arms[j].rotation.x = gateSpin[j]
      for (const { wing, hand } of slides) wing.position.x = hand * 0.667 * opening
      people.begin()
      if (Math.abs(eyeX - slideX) < 32) {
        const r = vendor.handoff || 0
        vendor.right = [-0.256, 1.187 + 0.114 * r + 0.057 * Math.sin(r * PI), 0.244 + 0.314 * r]
        people.put(3, slideX + 2.82, -2.77, PI, t * 0.63, r > 0 ? 0 : -0.2, 0, vendor)
        for (let j = 0; j < 18; j++) {
          const xx = slideX + [-12.1, -7.2, -4, -2.8, 4.64, 7.65, 10.29, 13.5, -16.86][j % 9]
          people.put(
            j + 1,
            xx,
            j >= 9 ? 8.65 : -1.33 - (j % 3) * 0.422,
            j >= 9 ? PI : 0.126 * Math.sin(j + t),
            t * 0.84,
          )
        }
      }
      for (const ox of offsets) {
        const cx = carX + ox
        if (Math.abs(eyeX - cx) > 24) continue
        for (let j = 0; j < 8; j++) {
          const zz = j % 2 ? 1.152 : -1.152
          people.put(
            j + (ox === 0 ? 4 : 1),
            cx + [-4.08, -3.59, -2.28, 1.72, 2.3, 3.46, 7.66, -7.64][j],
            1.63 + zz,
            zz > 0 ? PI : 0,
            t * 0.83,
            1,
          )
        }
      }
      people.end()
    },
  }
}
